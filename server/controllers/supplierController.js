import mongoose from "mongoose";
import Product from "../models/Product.js";
import Supplier from "../models/Supplier.js";

const supplierFields = ["name", "email", "phone", "address", "company"];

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
    const error = new Error("Invalid supplier ID.");
    error.statusCode = 400;
    throw error;
  }
}

export async function listSuppliers(req, res) {
  const suppliers = await Supplier.find().sort({ name: 1 });

  res.json({
    success: true,
    count: suppliers.length,
    data: suppliers,
  });
}

export async function getSupplier(req, res) {
  validateId(req.params.id);
  const supplier = await Supplier.findById(req.params.id);

  if (!supplier) {
    const error = new Error("Supplier not found.");
    error.statusCode = 404;
    throw error;
  }

  res.json({ success: true, data: supplier });
}

export async function createSupplier(req, res) {
  const supplier = await Supplier.create(pickFields(req.body, supplierFields));

  res.status(201).json({ success: true, data: supplier });
}

export async function updateSupplier(req, res) {
  validateId(req.params.id);
  const supplier = await Supplier.findByIdAndUpdate(
    req.params.id,
    pickFields(req.body, supplierFields),
    {
      new: true,
      runValidators: true,
    }
  );

  if (!supplier) {
    const error = new Error("Supplier not found.");
    error.statusCode = 404;
    throw error;
  }

  res.json({ success: true, data: supplier });
}

export async function deleteSupplier(req, res) {
  validateId(req.params.id);

  const productUsesSupplier = await Product.exists({ supplier: req.params.id });
  if (productUsesSupplier) {
    const error = new Error("Cannot delete a supplier that is used by products.");
    error.statusCode = 409;
    throw error;
  }

  const supplier = await Supplier.findByIdAndDelete(req.params.id);
  if (!supplier) {
    const error = new Error("Supplier not found.");
    error.statusCode = 404;
    throw error;
  }

  res.json({ success: true, message: "Supplier deleted." });
}
