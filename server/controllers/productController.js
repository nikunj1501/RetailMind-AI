const path = require('path');
const Product = require('../models/Product');
const Notification = require('../models/Notification');
const { isStoredImage, readImageDataUrl, saveImage, uniqueFilename, unlinkStoredFile } = require('../utils/imageStore');

const PRODUCT_IMAGE_DIR = path.join(__dirname, '..', 'uploads', 'products');
const PRODUCT_URL_PREFIX = '/uploads/products/';

const imageFields = (source) => {
  const list = Array.isArray(source?.images) ? [...source.images] : [];
  if (source?.imageUrl) list.push(source.imageUrl);
  return list;
};

// Images live on disk, so a base64 payload must go through the upload route instead of the document.
const hasInlineImage = (source) =>
  imageFields(source).some((value) => typeof value === 'string' && value.startsWith('data:'));

async function dropStoredImages(previous, stillUsed) {
  const keep = new Set(stillUsed);
  for (const url of imageFields(previous)) {
    if (isStoredImage(PRODUCT_URL_PREFIX, url) && !keep.has(url)) {
      await unlinkStoredFile(PRODUCT_IMAGE_DIR, PRODUCT_URL_PREFIX, url);
    }
  }
}

// Get all products / search & filter
exports.getProducts = async (req, res) => {
  try {
    const { search, category, brand } = req.query;
    let query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
      ];
    }
    if (category && category !== 'All') {
      query.$or = [
        { category: category },
        { categoryName: category },
      ];
    }
    if (brand && brand !== 'All') {
      query.brand = brand;
    }
    const products = await Product.find(query).sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single product
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add product
exports.createProduct = async (req, res) => {
  try {
    const body = req.body;
    if (hasInlineImage(body)) {
      return res.status(400).json({ message: 'Upload the image instead of sending it inline.' });
    }
    const name = body.name || body.title || 'New Product';
    const price = Number(body.price || body.sellingPrice || 0);
    const stockQuantity = Number(body.stockQuantity || body.currentStock || 0);
    const lowStockThreshold = Number(body.lowStockThreshold || body.minStockAlertThreshold || 10);
    const category = body.category || body.categoryName || 'General';

    const productData = {
      ...body,
      name,
      title: name,
      price,
      sellingPrice: price,
      stockQuantity,
      currentStock: stockQuantity,
      lowStockThreshold,
      minStockAlertThreshold: lowStockThreshold,
      category,
      categoryName: category,
      images: body.imageUrl ? [body.imageUrl] : (body.images || []),
    };

    const product = new Product(productData);
    const saved = await product.save();

    if (saved.stockQuantity <= saved.lowStockThreshold) {
      await Notification.create({
        title: 'Low Stock Alert',
        message: `Product '${saved.name}' was added with low stock (${saved.stockQuantity} remaining).`,
        type: 'LOW_STOCK',
        severity: 'high',
        relatedEntityId: saved._id,
      });
    }

    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update product
exports.updateProduct = async (req, res) => {
  try {
    const body = req.body;
    if (hasInlineImage(body)) {
      return res.status(400).json({ message: 'Upload the image instead of sending it inline.' });
    }
    if (body.name || body.title) {
      body.name = body.name || body.title;
      body.title = body.name;
    }
    if (body.price || body.sellingPrice) {
      const p = Number(body.price || body.sellingPrice);
      body.price = p;
      body.sellingPrice = p;
    }
    if (body.stockQuantity !== undefined || body.currentStock !== undefined) {
      const qty = Number(body.stockQuantity !== undefined ? body.stockQuantity : body.currentStock);
      body.stockQuantity = qty;
      body.currentStock = qty;
    }
    if (body.lowStockThreshold !== undefined || body.minStockAlertThreshold !== undefined) {
      const thresh = Number(body.lowStockThreshold !== undefined ? body.lowStockThreshold : body.minStockAlertThreshold);
      body.lowStockThreshold = thresh;
      body.minStockAlertThreshold = thresh;
    }

    const previous = await Product.findById(req.params.id);
    if (!previous) return res.status(404).json({ message: 'Product not found' });

    const updated = await Product.findByIdAndUpdate(req.params.id, body, { new: true });
    await dropStoredImages(previous, imageFields(updated));
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete product
exports.deleteProduct = async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Product not found' });
    await dropStoredImages(deleted, []);
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Attach a local image file to a product, replacing whatever it pointed at before
exports.uploadProductImage = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const image = readImageDataUrl(req.body.image);
    if (!image.ok) return res.status(image.status).json({ message: image.message });

    const filename = uniqueFilename(String(product._id), image.extension);
    await saveImage(PRODUCT_IMAGE_DIR, filename, image.buffer);

    const previousImages = imageFields(product);
    const url = `${PRODUCT_URL_PREFIX}${filename}`;
    product.imageUrl = url;
    product.images = [url];
    await product.save();

    await dropStoredImages({ images: previousImages }, [url]);

    res.json(product);
  } catch (error) {
    console.error('Product image upload error:', error.message);
    res.status(500).json({ message: error.message });
  }
};