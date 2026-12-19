import Product from "../models/Product.js";
import Sale from "../models/Sale.js";
import Supplier from "../models/Supplier.js";

export async function getDashboard(req, res) {
  const today = new Date();
  const endDate = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1)
  );
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 7);

  const [
    totalProducts,
    totalSuppliers,
    stockTotals,
    lowStockProductCount,
    outOfStockProductCount,
    inventoryValue,
    salesSummary,
    recentSales,
    lowStockProducts,
    categoryStock,
    dailySalesResults,
  ] = await Promise.all([
    Product.countDocuments(),
    Supplier.countDocuments(),
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalStockUnits: { $sum: "$quantity" },
        },
      },
    ]),
    Product.countDocuments({ $expr: { $lte: ["$quantity", "$lowStockThreshold"] } }),
    Product.countDocuments({ quantity: 0 }),
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalInventoryValue: {
            $sum: { $multiply: ["$costPrice", "$quantity"] },
          },
        },
      },
    ]),
    Sale.aggregate([
      {
        $group: {
          _id: null,
          totalSalesRevenue: { $sum: "$totalAmount" },
          totalSalesCount: { $sum: 1 },
        },
      },
    ]),
    Sale.find().sort({ saleDate: -1, _id: -1 }).limit(5),
    Product.find({
      $expr: { $lte: ["$quantity", "$lowStockThreshold"] },
    }).sort({ quantity: 1, name: 1 }),
    Product.aggregate([
      {
        $group: {
          _id: "$category",
          totalStockUnits: { $sum: "$quantity" },
          productCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          category: "$_id",
          totalStockUnits: 1,
          productCount: 1,
        },
      },
    ]),
    Sale.aggregate([
      { $match: { saleDate: { $gte: startDate, $lt: endDate } } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$saleDate", timezone: "UTC" },
          },
          totalSalesRevenue: { $sum: "$totalAmount" },
          totalSalesCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const dailySalesByDate = new Map(
    dailySalesResults.map((day) => [day._id, day])
  );
  const dailySales = [];

  for (let day = new Date(startDate); day < endDate; day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    const sales = dailySalesByDate.get(date);
    dailySales.push({
      date,
      totalSalesRevenue: sales?.totalSalesRevenue ?? 0,
      totalSalesCount: sales?.totalSalesCount ?? 0,
    });
  }

  res.json({
    success: true,
    data: {
      totalProducts,
      totalSuppliers,
      totalStockUnits: stockTotals[0]?.totalStockUnits ?? 0,
      lowStockProductCount,
      outOfStockProductCount,
      totalInventoryValue: inventoryValue[0]?.totalInventoryValue ?? 0,
      totalSalesRevenue: salesSummary[0]?.totalSalesRevenue ?? 0,
      totalSalesCount: salesSummary[0]?.totalSalesCount ?? 0,
      recentSales,
      lowStockProducts,
      categoryStock,
      dailySales,
    },
  });
}
