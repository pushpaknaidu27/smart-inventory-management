import mongoose from "mongoose";
import Product from "../models/Product.js";
import Sale from "../models/Sale.js";

function validateId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    const error = new Error("Invalid sale ID.");
    error.statusCode = 400;
    throw error;
  }
}

function validateProductId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }
}

function validateQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    const error = new Error("Quantity must be a positive integer.");
    error.statusCode = 400;
    throw error;
  }
}

export async function createSale(req, res) {
  const { product: productId, quantity } = req.body ?? {};
  validateProductId(productId);
  validateQuantity(quantity);

  const product = await Product.findOneAndUpdate(
    { _id: productId, quantity: { $gte: quantity } },
    { $inc: { quantity: -quantity } },
    { new: true, runValidators: true }
  );

  if (!product) {
    const productExists = await Product.exists({ _id: productId });
    if (!productExists) {
      const error = new Error("Product not found.");
      error.statusCode = 404;
      throw error;
    }

    const error = new Error("Insufficient stock for this sale.");
    error.statusCode = 409;
    throw error;
  }

  const totalAmount = product.sellingPrice * quantity;
  let sale;

  try {
    [sale] = await Sale.create([
      {
        product: product._id,
        productName: product.name,
        sku: product.sku,
        quantity,
        unitSellingPrice: product.sellingPrice,
        totalAmount,
      },
    ]);
  } catch (saleError) {
    try {
      const restoration = await Product.updateOne(
        { _id: product._id },
        { $inc: { quantity } },
        { runValidators: true }
      );
      if (restoration.matchedCount !== 1) {
        throw new Error("The product no longer exists for stock restoration.");
      }
    } catch (restoreError) {
      console.error("Failed to restore product stock after sale creation error.", {
        productId: String(product._id),
        quantity,
        saleError,
        restoreError,
      });

      const error = new Error(
        "Sale creation failed and stock restoration also failed."
      );
      error.statusCode = 500;
      throw error;
    }

    throw saleError;
  }

  res.status(201).json({ success: true, data: sale });
}

export async function listSales(req, res) {
  const sales = await Sale.find().sort({ saleDate: -1, _id: -1 });

  res.json({ success: true, count: sales.length, data: sales });
}

export async function getSale(req, res) {
  validateId(req.params.id);
  const sale = await Sale.findById(req.params.id);

  if (!sale) {
    const error = new Error("Sale not found.");
    error.statusCode = 404;
    throw error;
  }

  res.json({ success: true, data: sale });
}
