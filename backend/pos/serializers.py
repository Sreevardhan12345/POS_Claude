from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Category, Customer, InventoryLog, Product, Sale, SaleItem, StoreSettings, Tag, UserProfile


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "description"]


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name", "color"]


class ProductSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(source="category", queryset=Category.objects.all(), allow_null=True, required=False)
    tags = TagSerializer(many=True, read_only=True)
    tag_ids = serializers.PrimaryKeyRelatedField(source="tags", many=True, queryset=Tag.objects.all(), required=False)

    class Meta:
        model = Product
        fields = ["id", "sku", "name", "description", "price", "quantity", "category", "category_id", "tags", "tag_ids"]


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ["id", "name", "email", "phone"]


class SaleItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source="product.name")

    class Meta:
        model = SaleItem
        fields = ["id", "product", "product_name", "quantity", "unit_price", "subtotal"]
        read_only_fields = ["subtotal", "product_name"]


class InventoryLogSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source="product.name")

    class Meta:
        model = InventoryLog
        fields = ["id", "product", "product_name", "quantity", "record_type", "date", "note", "created_at"]
        read_only_fields = ["product_name", "created_at"]


class UserSerializer(serializers.ModelSerializer):
    role = serializers.CharField(source="profile.role", default="staff")
    is_superuser = serializers.BooleanField(read_only=True)
    password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "role", "is_superuser", "password"]
        extra_kwargs = {"password": {"write_only": True}}

    def create(self, validated_data):
        profile_data = validated_data.pop("profile", {})
        password = validated_data.pop("password", None)
        user = User.objects.create(**validated_data)
        if password:
            user.set_password(password)
            user.save()
        role = profile_data.get("role") or "staff"
        UserProfile.objects.update_or_create(user=user, defaults={"role": role})
        return user

    def update(self, instance, validated_data):
        profile_data = validated_data.pop("profile", {})
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        if profile_data.get("role"):
            UserProfile.objects.update_or_create(user=instance, defaults={"role": profile_data["role"]})
        return instance


class StoreSettingsSerializer(serializers.ModelSerializer):
    owner = serializers.ReadOnlyField(source="owner.username")
    owner_id = serializers.PrimaryKeyRelatedField(source="owner", queryset=User.objects.all(), allow_null=True, required=False)

    class Meta:
        model = StoreSettings
        fields = ["id", "name", "tagline", "address", "phone", "email", "owner", "owner_id"]


class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    customer = CustomerSerializer(required=False, allow_null=True)
    created_by = serializers.ReadOnlyField(source="created_by.username")
    total = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Sale
        fields = ["id", "customer", "created_by", "created_at", "items", "total"]
        read_only_fields = ["created_at", "total", "created_by"]

    def create(self, validated_data):
        customer_data = validated_data.pop("customer", None)
        items_data = validated_data.pop("items", [])
        customer = None
        if customer_data:
            customer, _ = Customer.objects.get_or_create(**customer_data)
        user = None
        request = self.context.get("request")
        if request and hasattr(request, "user") and request.user.is_authenticated:
            user = request.user
        sale = Sale.objects.create(customer=customer, created_by=user)
        for item_data in items_data:
            product = item_data["product"]
            quantity = item_data["quantity"]
            unit_price = item_data.get("unit_price", product.price)
            SaleItem.objects.create(sale=sale, product=product, quantity=quantity, unit_price=unit_price)
            product.quantity = max(product.quantity - quantity, 0)
            product.save()
        return sale
