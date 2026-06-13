from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet,
    CustomerViewSet,
    InventoryLogViewSet,
    ProductViewSet,
    SaleViewSet,
    StoreSettingsViewSet,
    TagViewSet,
    UserViewSet,
)

router = DefaultRouter()
router.register(r"products", ProductViewSet)
router.register(r"categories", CategoryViewSet)
router.register(r"customers", CustomerViewSet)
router.register(r"inventory-logs", InventoryLogViewSet)
router.register(r"sales", SaleViewSet)
router.register(r"settings", StoreSettingsViewSet, basename="settings")
router.register(r"tags", TagViewSet)
router.register(r"users", UserViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
