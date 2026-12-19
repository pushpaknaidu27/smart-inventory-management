import mongoose from "mongoose";
import Product from "../models/Product.js";
import Supplier from "../models/Supplier.js";

const productFields = [
  "name",
  "sku",
  "category",
  "description",
  "costPrice",
  "sellingPrice",
  "quantity",
  "lowStockThreshold",
  "supplier",
];

function pickFields(source, fields) {
  const body = source && typeof source === "object" ? source : {};

  return Object.fromEntries(
    fields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [field, body[field]])
  );
}

function validateId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }
}

async function validateSupplierReference(supplierId) {
  if (supplierId === undefined || supplierId === null || supplierId === "") {
    return supplierId === "" ? null : supplierId;
  }

  if (!mongoose.isObjectIdOrHexString(supplierId)) {
    const error = new Error("Invalid supplier ID.");
    error.statusCode = 400;
    throw error;
  }

  const supplierExists = await Supplier.exists({ _id: supplierId });
  if (!supplierExists) {
    const error = new Error("Supplier not found.");
    error.statusCode = 400;
    throw error;
  }

  return supplierId;
}

async function normalizeSupplierField(data) {
  if (Object.hasOwn(data, "supplier")) {
    data.supplier = await validateSupplierReference(data.supplier);
  }
  return data;
}

export async function listProducts(req, res) {
  const search = req.query.search?.trim();
  const filter = search
    ? {
        $or: [
          { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
          { sku: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
        ],
      }
    : {};

  const products = await Product.find(filter)
    .populate("supplier")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: products.length,
    data: products,
  });
}

export async function listLowStockProducts(req, res) {
  const products = await Product.find({
    $expr: { $lte: ["$quantity", "$lowStockThreshold"] },
  })
    .populate("supplier")
    .sort({ quantity: 1, name: 1 });

  res.json({
    success: true,
    count: products.length,
    data: products,
  });
}

export async function getProduct(req, res) {
  validateId(req.params.id);
  const product = await Product.findById(req.params.id).populate("supplier");

  if (!product) {
    const error = new Error("Product not found.");
    error.statusCode = 404;
    throw error;
  }

  res.json({ success: true, data: product });
}

export async function createProduct(req, res) {
  const data = await normalizeSupplierField(pickFields(req.body, productFields));
  const product = await Product.create(data);

  await product.populate("supplier");
  res.status(201).json({ success: true, data: product });
}

export async function updateProduct(req, res) {
  validateId(req.params.id);
  const data = await normalizeSupplierField(pickFields(req.body, productFields));
  const product = await Product.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  }).populate("supplier");

  if (!product) {
    const error = new Error("Product not found.");
    error.statusCode = 404;
    throw error;
  }

  res.json({ success: true, data: product });
}

export async function deleteProduct(req, res) {
  validateId(req.params.id);
  const product = await Product.findByIdAndDelete(req.params.id);

  if (!product) {
    const error = new Error("Product not found.");
    error.statusCode = 404;
    throw error;
  }

  res.json({ success: true, message: "Product deleted." });
}
