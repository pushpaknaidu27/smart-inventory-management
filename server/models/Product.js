import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    costPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isFinite,
    },
    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isFinite,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 10,
      validate: Number.isInteger,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model("Product", productSchema);

export default Product;
