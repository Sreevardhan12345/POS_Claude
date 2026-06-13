import csv
from io import TextIOWrapper

from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.http import HttpResponse
from rest_framework import authentication, permissions, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Category, Customer, InventoryLog, Product, Sale, StoreSettings, Tag, UserProfile
from .serializers import (
    CategorySerializer,
    CustomerSerializer,
    InventoryLogSerializer,
    ProductSerializer,
    SaleSerializer,
    StoreSettingsSerializer,
    TagSerializer,
    UserSerializer,
)


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.prefetch_related("tags").all().order_by("name")
    serializer_class = ProductSerializer

    @action(detail=False, methods=["get"], url_path="export_csv")
    def export_csv(self, request):
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = "attachment; filename=products.csv"
        writer = csv.writer(response)
        writer.writerow(["sku", "name", "description", "price", "quantity", "category", "tags"])
        for product in self.get_queryset():
            writer.writerow([
                product.sku,
                product.name,
                product.description,
                f"{product.price:.2f}",
                product.quantity,
                product.category.name if product.category else "",
                ";".join(tag.name for tag in product.tags.all()),
            ])
        return response

    @action(detail=False, methods=["post"], url_path="import_csv")
    def import_csv(self, request):
        csv_file = request.FILES.get("file")
        if not csv_file:
            return Response({"detail": "CSV file is required."}, status=HTTP_400_BAD_REQUEST)

        try:
            text_file = TextIOWrapper(csv_file.file, encoding="utf-8")
            reader = csv.DictReader(text_file)
        except Exception as exc:
            return Response({"detail": f"Unable to read CSV file: {exc}"}, status=HTTP_400_BAD_REQUEST)

        created = 0
        updated = 0
        for row in reader:
            sku = row.get("sku", "").strip()
            if not sku:
                continue
            category_name = row.get("category", "").strip()
            category = None
            if category_name:
                category, _ = Category.objects.get_or_create(name=category_name)

            tag_names = [name.strip() for name in row.get("tags", "").split(";") if name.strip()]
            product_data = {
                "name": row.get("name", "").strip(),
                "description": row.get("description", "").strip(),
                "price": row.get("price", "0").strip() or "0",
                "quantity": int(row.get("quantity", "0").strip() or 0),
                "category": category,
            }

            product, created_flag = Product.objects.update_or_create(
                sku=sku,
                defaults=product_data,
            )

            if tag_names:
                tags = []
                for name in tag_names:
                    tag, _ = Tag.objects.get_or_create(name=name)
                    tags.append(tag)
                product.tags.set(tags)
            else:
                product.tags.clear()
            if created_flag:
                created += 1
            else:
                updated += 1

        return Response({"created": created, "updated": updated})


class TagViewSet(viewsets.ModelViewSet):
    queryset = Tag.objects.all().order_by("name")
    serializer_class = TagSerializer
    authentication_classes = [authentication.TokenAuthentication]
    permission_classes = [permissions.IsAuthenticated]


class InventoryLogViewSet(viewsets.ModelViewSet):
    queryset = InventoryLog.objects.select_related("product").all()
    serializer_class = InventoryLogSerializer
    authentication_classes = [authentication.TokenAuthentication]
    permission_classes = [permissions.IsAuthenticated]


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all().order_by("name")
    serializer_class = CategorySerializer
    authentication_classes = [authentication.TokenAuthentication]
    permission_classes = [permissions.IsAuthenticated]


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all().order_by("name")
    serializer_class = CustomerSerializer
    authentication_classes = [authentication.TokenAuthentication]
    permission_classes = [permissions.IsAuthenticated]


class SaleViewSet(viewsets.ModelViewSet):
    queryset = Sale.objects.all().order_by("-created_at")
    serializer_class = SaleSerializer
    authentication_classes = [authentication.TokenAuthentication]
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=["get"])
    def summary(self, request):
        total_sales = sum(s.total for s in self.get_queryset())
        total_products = Product.objects.count()
        return Response({"total_sales": total_sales, "total_products": total_products})


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by("username")
    serializer_class = UserSerializer
    authentication_classes = [authentication.TokenAuthentication]

    def get_permissions(self):
        if self.action == "login":
            return [permissions.AllowAny()]
        if self.action == "create" and not User.objects.exists():
            return [permissions.AllowAny()]
        if self.action == "create" and User.objects.exists():
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated()]

    def has_manage_permission(self, request, target_user=None):
        profile = getattr(request.user, "profile", None)
        if profile is None:
            return False
        if profile.role == "owner":
            return True
        if profile.role == "manager":
            if target_user is None:
                return True
            target_profile = getattr(target_user, "profile", None)
            return target_profile is None or target_profile.role != "owner"
        return False

    @action(detail=False, methods=["post"], url_path="login", permission_classes=[permissions.AllowAny])
    def login(self, request):
        username = request.data.get("username")
        password = request.data.get("password")
        user = authenticate(request, username=username, password=password)
        if not user:
            return Response({"detail": "Invalid credentials."}, status=status.HTTP_400_BAD_REQUEST)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": self.get_serializer(user).data})

    @action(detail=False, methods=["post"], url_path="logout", permission_classes=[permissions.IsAuthenticated])
    def logout(self, request):
        if request.auth:
            request.auth.delete()
        return Response({"detail": "Logged out"})

    @action(detail=False, methods=["get"], url_path="me", permission_classes=[permissions.IsAuthenticated])
    def me(self, request):
        return Response(self.get_serializer(request.user).data)

    def create(self, request, *args, **kwargs):
        data = request.data.copy()
        if User.objects.exists() and request.user.is_authenticated:
            if not self.has_manage_permission(request):
                return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
            role = data.get("profile", {}).get("role") or data.get("role")
            if role == "owner" and getattr(request.user.profile, "role", None) != "owner":
                return Response({"detail": "Cannot create owner users."}, status=status.HTTP_403_FORBIDDEN)
        elif not User.objects.exists():
            role = data.get("profile", {}).get("role") or data.get("role")
            if role != "owner":
                data["profile"] = {"role": "owner"}

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        target_user = self.get_object()
        if not self.has_manage_permission(request, target_user):
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        role = request.data.get("profile", {}).get("role") or request.data.get("role")
        if role == "owner" and getattr(request.user.profile, "role", None) != "owner":
            return Response({"detail": "Cannot assign owner role."}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        target_user = self.get_object()
        if not self.has_manage_permission(request, target_user):
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)


class StoreSettingsViewSet(viewsets.ModelViewSet):
    queryset = StoreSettings.objects.all()
    serializer_class = StoreSettingsSerializer
    authentication_classes = [authentication.TokenAuthentication]
    permission_classes = [permissions.AllowAny]

    def list(self, request, *args, **kwargs):
        setting = self.get_queryset().first()
        if not setting:
            return Response({})
        return Response(self.get_serializer(setting).data)

    def create(self, request, *args, **kwargs):
        if not request.user.is_authenticated:
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        profile = getattr(request.user, "profile", None)
        role = getattr(profile, "role", None)
        if role not in ["manager", "owner"]:
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        if not request.user.is_authenticated:
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        profile = getattr(request.user, "profile", None)
        role = getattr(profile, "role", None)
        if role not in ["manager", "owner"]:
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        if not request.user.is_authenticated:
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        profile = getattr(request.user, "profile", None)
        role = getattr(profile, "role", None)
        if role != "owner":
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)
