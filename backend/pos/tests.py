import io
import csv
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from .models import Category, Product


class ProductImportExportTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(name="Beverages")
        Product.objects.create(sku="SKU-001", name="Coffee", price=3.5, quantity=10, category=self.category)

    def test_export_csv(self):
        url = reverse("product-list") + "export_csv/"
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response["Content-Type"], "text/csv")
        text = response.content.decode("utf-8")
        reader = csv.DictReader(io.StringIO(text))
        rows = list(reader)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["sku"], "SKU-001")
        self.assertEqual(rows[0]["category"], "Beverages")

    def test_import_csv_creates_and_updates(self):
        url = reverse("product-list") + "import_csv/"
        csv_content = "sku,name,description,price,quantity,category\n"
        csv_content += "SKU-002,Tea,,2.5,15,Beverages\n"
        csv_content += "SKU-001,Coffee Hot,Strong roast,4.0,12,Beverages\n"
        response = self.client.post(url, {"file": io.BytesIO(csv_content.encode("utf-8"))}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["created"], 1)
        self.assertEqual(response.data["updated"], 1)
        self.assertTrue(Product.objects.filter(sku="SKU-002").exists())
        product = Product.objects.get(sku="SKU-001")
        self.assertEqual(product.name, "Coffee Hot")
        self.assertEqual(product.quantity, 12)
