import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  getProducts,
  generateAdvertisement,
  generateCampaignContent,
  getAIProductAssociations,
  getAICustomerSegments,
} from '../api';
import {
  Sparkles, Download, RefreshCw, Copy, CheckCircle2, Image as ImageIcon,
  Tag, Check, Zap, ShoppingBag, Plus, AlertCircle, Layers,
  MessageSquare, Mail, Send, FileText, CheckCheck
} from 'lucide-react';
import { cn } from '../utils/utils';
import {
  formatPrice,
  parsePromotionalIntent,
  calculateDiscountedPrice,
  calculateComboPricing,
  LAYOUT_STYLES,
  DUAL_LAYOUT_STYLES,
  VISUAL_STYLES,
  buildAIVisualPrompt,
} from '../utils/advertisementUtils';
import AdvertisementCompositor from '../components/AdvertisementCompositor';
import { toPng } from 'html-to-image';
import CustomSelect from '../components/ui/CustomSelect';
import ProductSelectorCard from '../components/ui/ProductSelectorCard';

// Generation status steps for the multi-step progress indicator
const GENERATION_STEPS = [
  { label: 'Fetching product information...', icon: '📦' },
  { label: 'Loading product images...', icon: '🖼️' },
  { label: 'Preparing campaign composition...', icon: '🎯' },
  { label: 'Generating background...', icon: '🎨' },
  { label: 'Compositing products...', icon: '🧩' },
  { label: 'Rendering advertisement...', icon: '⚡' },
  { label: 'Finalizing poster...', icon: '✨' },
];

export default function AIMarketing({ onNavigate }) {
  const [activeTab, setActiveTab] = useState('visual'); // 'visual' | 'copy'

  const [products, setProducts] = useState([]);
  const [loadingProds, setLoadingProds] = useState(true);
  const [productMode, setProductMode] = useState('single'); // 'single' | 'dual' | 'multiple'
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedProductObj, setSelectedProductObj] = useState(null);
  const [selectedProductIds, setSelectedProductIds] = useState(['', '']);
  const [discountType, setDiscountType] = useState('auto'); // 'auto' | 'percentage' | 'flat' | 'none'
  const [discountValue, setDiscountValue] = useState(15);
  const [campaignName, setCampaignName] = useState('');
  const [recommendationMeta, setRecommendationMeta] = useState(null);
  const [extraNotes, setExtraNotes] = useState('');
  const [aspectStyle, setAspectStyle] = useState('square');
  const [layoutStyle, setLayoutStyle] = useState('hero-center');
  const [imageStyle, setImageStyle] = useState('commercial studio product photography');
  const designVariation = 0;
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [genError, setGenError] = useState('');
  const [result, setResult] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [bgLoaded, setBgLoaded] = useState(false);
  const [bgError, setBgError] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Omnichannel Copy Suite state
  const [copyForm, setCopyForm] = useState({
    productId: '',
    productName: '',
    category: '',
    objective: 'increase_sales',
    targetCustomerGroup: 'Regular Shoppers',
    discountValue: 15,
    festivalName: '',
    channels: ['whatsapp', 'email', 'sms', 'social'],
  });
  const [copyResult, setCopyResult] = useState(null);
  const [isGeneratingCopy, setIsGeneratingCopy] = useState(false);
  const [copyProductMode, setCopyProductMode] = useState('single'); // 'single' | 'dual' | 'multiple'
  const [copyProductIds, setCopyProductIds] = useState(['', '']);
  const [copyError, setCopyError] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);

  // ML Recommendations State (Section 17)
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  useEffect(() => {
    const loadMLRecommendations = async () => {
      try {
        setLoadingRecs(true);
        const [assocRes, rfmRes] = await Promise.allSettled([
          getAIProductAssociations(),
          getAICustomerSegments(),
        ]);
        const recList = [];
        if (assocRes.status === 'fulfilled' && assocRes.value?.rules?.length > 0) {
          assocRes.value.rules.forEach((rule) => {
            recList.push({
              id: `REC-ASSOC-${rule.antecedent[0]}-${rule.consequent[0]}`,
              title: `${rule.antecedent[0]} + ${rule.consequent[0]} Combo`,
              targetAudience: 'High-affinity Cross-buyers',
              products: `${rule.antecedent[0]} + ${rule.consequent[0]}`,
              primaryProduct: rule.antecedent[0],
              secondaryProduct: rule.consequent[0],
              reason: `Strong historical purchase association (Lift: ${rule.lift}x, Confidence: ${Math.round(rule.confidence * 100)}%)`,
              suggestedCampaign: rule.bundleOfferName || 'Festival Combo Bundle',
              source: 'Association Mining (Apriori)',
              discount: 15,
            });
          });
        }
        if (rfmRes.status === 'fulfilled' && rfmRes.value?.segments) {
          const segs = rfmRes.value.segments;
          if (segs.VIP && segs.VIP.count > 0) {
            recList.push({
              id: 'REC-RFM-VIP',
              title: 'VIP Exclusive Rewards Campaign',
              targetAudience: `Top Tier VIPs (${segs.VIP.count} customers, ₹${segs.VIP.totalRevenue.toLocaleString('en-IN')} spend)`,
              products: 'Storewide Flagship Catalog',
              reason: 'Customer RFM clustering identified highest lifetime value & purchase frequency cohort.',
              suggestedCampaign: 'Exclusive VIP Festival Privilege Pass',
              source: 'Customer RFM Segmentation (K-Means)',
              discount: 20,
            });
          }
          if (segs['At Risk'] && segs['At Risk'].count > 0) {
            recList.push({
              id: 'REC-RFM-ATRISK',
              title: 'At-Risk Customer Win-Back Promotion',
              targetAudience: `Lapsed High Spenders (${segs['At Risk'].count} customers)`,
              products: 'Personalized Re-order Picks',
              reason: `Customers spent ₹${segs['At Risk'].totalRevenue.toLocaleString('en-IN')} previously but haven't bought in ${segs['At Risk'].avgRecency} days.`,
              suggestedCampaign: 'We Miss You! Comeback Coupon',
              source: 'Customer RFM Segmentation (K-Means)',
              discount: 25,
            });
          }
        }
        setRecommendations(recList);
      } catch (e) {
        console.error('Failed to load ML recommendations:', e);
      } finally {
        setLoadingRecs(false);
      }
    };
    loadMLRecommendations();
  }, []);

  const compositorRef = useRef(null);
  const previewContainerRef = useRef(null);
  const [previewScale, setPreviewScale] = useState(1);

  // Dynamically calculate preview scale to fit the container without modifying actual canvas size
  useEffect(() => {
    if (!previewContainerRef.current || !result) return;
    
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const aspect = result.aspectStyle || 'square';
        
        let canvasWidth = 1080;
        let canvasHeight = 1080;
        if (aspect === 'story') { canvasWidth = 1080; canvasHeight = 1920; }
        if (aspect === 'landscape') { canvasWidth = 1920; canvasHeight = 1080; }
        
        // Leave 40px of padding inside the container
        const scaleX = (width - 40) / canvasWidth;
        const scaleY = (height - 40) / canvasHeight;
        
        setPreviewScale(Math.min(scaleX, scaleY, 1)); // Max scale 1x
      }
    });
    
    observer.observe(previewContainerRef.current);
    return () => observer.disconnect();
  }, [result]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoadingProds(true);
        const data = await getProducts();
        setProducts(data);
        if (data.length > 0) {
          const first = data[0];
          setSelectedProduct(first.title || first.name);
          setSelectedProductObj(first);
        }
      } catch (err) {
        console.error('Error loading products for AI advertisement generator:', err);
      } finally {
        setLoadingProds(false);
      }
    };
    load();
  }, []);

  // Pre-fill parameters from URL queries (e.g. from Festivals or AI Insights)
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const festivalName = searchParams.get('festivalName');
    const discount = searchParams.get('discount');
    const objective = searchParams.get('objective');
    const prodId = searchParams.get('productId');
    const prodName = searchParams.get('productName');
    const tabParam = searchParams.get('tab');

    if (tabParam === 'copy' || tabParam === 'content') {
      setActiveTab('copy');
    }
    if (festivalName) {
      setExtraNotes(prev => prev || `Special festival offer for ${festivalName}! Flat ${discount || 15}% OFF.`);
      setCopyForm(prev => ({ ...prev, festivalName, discountValue: Number(discount) || 15 }));
    }
    if (objective) {
      setCopyForm(prev => ({ ...prev, objective }));
    }
    if (prodId && products.length > 0) {
      const found = products.find(p => String(p._id) === String(prodId) || (p.title || p.name) === prodName);
      if (found) {
        setSelectedProduct(found.title || found.name);
        setSelectedProductObj(found);
        setCopyForm(prev => ({
          ...prev,
          productId: found._id,
          productName: found.title || found.name,
          category: found.categoryName || found.category || '',
        }));
      }
    }
  }, [products]);

  const handleCopyModeChange = (nextMode) => {
    setCopyProductMode(nextMode);
    setCopyError('');
    if (nextMode !== 'single') {
      setCopyProductIds((prev) => {
        const cleaned = prev.filter(Boolean);
        if (cleaned.length >= 2) return nextMode === 'dual' ? cleaned.slice(0, 2) : cleaned.slice(0, 5);
        const firstId = selectedProductObj?._id ? String(selectedProductObj._id) : products[0]?._id ? String(products[0]._id) : '';
        const secondProd = products.find((p) => String(p._id) !== firstId);
        return [firstId, secondProd ? String(secondProd._id) : ''];
      });
    }
  };

  const handleGenerateCopy = async (e) => {
    if (e) e.preventDefault();
    setCopyError('');

    if (copyProductMode !== 'single') {
      const chosenIds = copyProductIds.filter(Boolean);
      if (chosenIds.length < 2) {
        setCopyError(
          copyProductMode === 'dual'
            ? 'Please select both Product 1 and Product 2 before generating copy.'
            : 'Please select at least 2 products for Multiple Products mode.'
        );
        return;
      }
      if (new Set(chosenIds).size !== chosenIds.length) {
        setCopyError('Duplicate products cannot be selected.');
        return;
      }
    }

    setIsGeneratingCopy(true);
    try {
      if (copyProductMode === 'single') {
        const p = selectedProductObj || products.find(prod => String(prod._id) === String(copyForm.productId));
        const res = await generateCampaignContent({
          productId: p?._id || copyForm.productId,
          productName: p?.title || p?.name || copyForm.productName,
          category: p?.categoryName || p?.category || copyForm.category,
          objective: copyForm.objective,
          targetCustomerGroup: copyForm.targetCustomerGroup,
          discountValue: Number(copyForm.discountValue) || 15,
          festivalName: copyForm.festivalName,
          channels: copyForm.channels,
        });
        setCopyResult(res);
      } else {
        const chosenObjs = copyProductIds
          .filter(Boolean)
          .map((id) => products.find((prod) => String(prod._id) === String(id)))
          .filter(Boolean);

        const res = await generateCampaignContent({
          products: chosenObjs.map((prod) => ({
            productId: prod._id,
            name: prod.title || prod.name,
          })),
          productName: chosenObjs.map((prod) => prod.title || prod.name).join(' + '),
          category: Array.from(new Set(chosenObjs.map((prod) => prod.categoryName || prod.category || 'General'))).join(' & '),
          objective: copyForm.objective,
          targetCustomerGroup: copyForm.targetCustomerGroup,
          discountValue: Number(copyForm.discountValue) || 15,
          festivalName: copyForm.festivalName,
          channels: copyForm.channels,
        });
        setCopyResult(res);
      }
    } catch (err) {
      setCopyError('Failed to generate campaign content: ' + err.message);
    } finally {
      setIsGeneratingCopy(false);
    }
  };

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleProductSelect = (productTitle) => {
    setSelectedProduct(productTitle);
    const found = products.find((p) => (p.title || p.name) === productTitle);
    setSelectedProductObj(found || null);
    if (found) {
      setCopyForm(prev => ({
        ...prev,
        productId: found._id,
        productName: found.title || found.name,
        category: found.categoryName || found.category || '',
      }));
      if (result) {
        const newProdImage = found.mainImage || (found.images && found.images[0]) || found.imageUrl || found.image || null;
        setResult(prev => ({
          ...prev,
          productName: found.title || found.name,
          brand: found.brand || prev.brand,
          category: found.categoryName || found.category || prev.category,
          originalPrice: found.sellingPrice || found.price || prev.originalPrice,
          dbImageUrl: newProdImage,
          imageUrl: newProdImage,
        }));
      }
    }
  };

  // Multi-step generation status animation
  const animateGenerationSteps = useCallback(() => {
    setGenerationStep(0);
    const intervals = [0, 300, 700, 1200, 1800, 2600, 3500];
    const timers = intervals.map((delay, i) =>
      setTimeout(() => setGenerationStep(i), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  // Mark background ready immediately when using default procedural templates
  useEffect(() => {
    if (result && !result.posterImageUrl) {
      setBgLoaded(true);
    } else if (result && !bgLoaded && !bgError) {
      const timer = setTimeout(() => {
        setBgLoaded(true);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [result, bgLoaded, bgError]);

  const activeLayoutOptions = productMode === 'single' ? LAYOUT_STYLES : DUAL_LAYOUT_STYLES;

  const handleProductModeChange = (nextMode) => {
    setProductMode(nextMode);
    setGenError('');
    if (nextMode === 'single') {
      if (!LAYOUT_STYLES.some((l) => l.id === layoutStyle)) {
        setLayoutStyle('hero-center');
      }
    } else {
      if (!DUAL_LAYOUT_STYLES.some((l) => l.id === layoutStyle)) {
        setLayoutStyle('dual_spotlight');
      }
      setSelectedProductIds((prev) => {
        const cleaned = prev.filter(Boolean);
        if (cleaned.length >= 2) return nextMode === 'dual' ? cleaned.slice(0, 2) : cleaned.slice(0, 5);
        const firstId = selectedProductObj?._id ? String(selectedProductObj._id) : products[0]?._id ? String(products[0]._id) : '';
        const secondProd = products.find((p) => String(p._id) !== firstId);
        const secondId = secondProd ? String(secondProd._id) : '';
        return [firstId, secondId];
      });
    }
  };

  const handleShuffleLayout = () => {
    const list = activeLayoutOptions;
    const currentIndex = list.findIndex((l) => l.id === layoutStyle);
    const nextIndex = (currentIndex + 1) % list.length;
    const nextLayout = list[nextIndex].id;
    setLayoutStyle(nextLayout);
    if (result) {
      setResult((prev) => ({
        ...prev,
        layoutStyle: nextLayout,
        layout: nextLayout,
      }));
    }
  };

  const handleLayoutSelect = (lId) => {
    setLayoutStyle(lId);
    if (result) {
      setResult((prev) => ({
        ...prev,
        layoutStyle: lId,
        layout: lId,
      }));
    }
  };

  const handleAspectSelect = (aId) => {
    setAspectStyle(aId);
    if (result) {
      setBgLoaded(true);
      setBgError(false);
      setResult((prev) => ({
        ...prev,
        aspectStyle: aId,
        posterImageUrl: null,
      }));
    }
  };

  const handleStyleSelect = (styleId) => {
    setImageStyle(styleId);
    if (result) {
      const prodObj = selectedProductObj || products.find((p) => (p.title || p.name) === selectedProduct);
      const cat = prodObj ? (prodObj.categoryName || prodObj.category) : (result.category || 'General');
      const currentDesign = result.designVariation ?? designVariation;
      const newPrompt = buildAIVisualPrompt(selectedProduct, cat, styleId, result.campaignType, result.layoutStyle || layoutStyle, currentDesign);

      setBgLoaded(true);
      setBgError(false);
      setResult((prev) => ({
        ...prev,
        imageStyle: styleId,
        designVariation: currentDesign,
        posterImageUrl: null,
        aiVisualPrompt: newPrompt,
      }));
    }
  };

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    setGenError('');
    let cleanup = () => {};

    try {
      if (productMode !== 'single') {
        const chosenIds = selectedProductIds.filter(Boolean);
        const requiredMin = 2;
        if (chosenIds.length < requiredMin) {
          setGenError(
            productMode === 'dual'
              ? 'Please select both Product 1 and Product 2 before generating.'
              : 'Please select at least 2 products for Multiple Products mode.'
          );
          return;
        }
        if (new Set(chosenIds).size !== chosenIds.length) {
          setGenError('Duplicate products cannot be selected in the same combo.');
          return;
        }
        const chosenObjs = chosenIds.map((id) => products.find((p) => String(p._id) === String(id))).filter(Boolean);
        const missingImgProd = chosenObjs.find(
          (p) => !(p.mainImage || (p.images && p.images[0]) || p.imageUrl || p.image)
        );
        if (missingImgProd) {
          setGenError(
            `Product "${missingImgProd.title || missingImgProd.name}" is missing a product image. Please upload an image in Products first.`
          );
          return;
        }
        const outOfStockProd = chosenObjs.find((p) => {
          const stock = p.currentStock !== undefined && p.currentStock !== null ? p.currentStock : p.stockQuantity || 0;
          return stock <= 0;
        });
        if (outOfStockProd) {
          setGenError(
            `Product "${outOfStockProd.title || outOfStockProd.name}" is currently out of stock.`
          );
          return;
        }
      }

      setIsGenerating(true);
      setResult(null);
      setCopiedUrl(false);
      setBgLoaded(false);
      setBgError(false);

      cleanup = animateGenerationSteps();

      if (productMode === 'single') {
        const prodObj = selectedProductObj || products.find((p) => (p.title || p.name) === selectedProduct);
        if (!prodObj) {
          throw new Error('Please select a product from the catalog.');
        }
        const cat = prodObj.categoryName || prodObj.category || 'General';
        const resolvedImage =
          prodObj.mainImage || (prodObj.images && prodObj.images[0]) || prodObj.imageUrl || prodObj.image || '';

        const payload = {
          mode: 'single',
          productName: selectedProduct,
          productId: prodObj._id,
          category: cat,
          extraNotes,
          aspectStyle,
          imageStyle,
          designVariation,
          layoutStyle,
          dbImageUrl: resolvedImage,
          imageUrl: resolvedImage,
        };
        if (discountType !== 'auto') {
          payload.campaign = {
            name: campaignName || undefined,
            discountType,
            discountValue: Number(discountValue) || 0,
          };
        }

        const res = await generateAdvertisement(payload);
        setResult({
          ...res,
          dbImageUrl: res?.dbImageUrl || resolvedImage || null,
          imageUrl: res?.imageUrl || res?.dbImageUrl || resolvedImage || null,
          layoutStyle: res?.layoutStyle || layoutStyle,
          imageStyle: res?.imageStyle || imageStyle,
          designVariation: res?.designVariation ?? designVariation,
          aspectStyle: res?.aspectStyle || aspectStyle,
        });
      } else {
        const chosenObjs = selectedProductIds
          .filter(Boolean)
          .map((id) => products.find((p) => String(p._id) === String(id)))
          .filter(Boolean);

        const payload = {
          mode: productMode,
          products: chosenObjs.map((p) => ({
            productId: p._id,
            name: p.title || p.name,
            price: p.sellingPrice || p.price || 0,
            image: p.mainImage || (p.images && p.images[0]) || p.imageUrl || p.image || '',
          })),
          campaign: {
            name: campaignName || recommendationMeta?.campaignName || 'Combo Offer',
            discountType: discountType === 'auto' ? undefined : discountType,
            discountValue: discountType === 'auto' ? undefined : Number(discountValue) || 0,
            objective: recommendationMeta?.objective,
            targetAudience: recommendationMeta?.targetAudience,
            recommendationId: recommendationMeta?.recommendationId,
          },
          extraNotes,
          aspectStyle,
          imageStyle,
          designVariation,
          layoutStyle,
        };

        const res = await generateAdvertisement(payload);
        setResult({
          ...res,
          layoutStyle: res?.layoutStyle || layoutStyle,
          imageStyle: res?.imageStyle || imageStyle,
          designVariation: res?.designVariation ?? designVariation,
          aspectStyle: res?.aspectStyle || aspectStyle,
        });
      }
    } catch (err) {
      setGenError(err.message || 'AI Advertisement Generation failed. Please try again.');
    } finally {
      cleanup();
      setIsGenerating(false);
      setGenerationStep(0);
    }
  };

  const handleDownload = async () => {
    if (!compositorRef.current) return;
    try {
      setIsDownloading(true);

      const activeAspect = result?.aspectStyle || aspectStyle || 'square';
      const activeLayout = result?.layoutStyle || layoutStyle || 'hero-center';
      let targetWidth = 1080;
      let targetHeight = 1080;
      if (activeAspect === 'story') {
        targetWidth = 1080;
        targetHeight = 1920;
      } else if (activeAspect === 'landscape') {
        targetWidth = 1920;
        targetHeight = 1080;
      }

      // Wait a tick for any pending layout/image paint
      await new Promise((r) => setTimeout(r, 100));

      const exportOptions = {
        width: targetWidth,
        height: targetHeight,
        canvasWidth: targetWidth,
        canvasHeight: targetHeight,
        pixelRatio: 1,
        backgroundColor: '#07090e',
        cacheBust: true,
        style: {
          transform: 'none',
          margin: '0',
        },
      };

      let dataUrl;
      try {
        dataUrl = await toPng(compositorRef.current, exportOptions);
      } catch (fontOrCorsErr) {
        // Retry skipping external font embedding if a stylesheet/font blocks CORS
        console.warn('Retrying export with skipFonts:', fontOrCorsErr);
        dataUrl = await toPng(compositorRef.current, { ...exportOptions, skipFonts: true });
      }

      const a = document.createElement('a');
      a.href = dataUrl;
      const prodSlug = (result?.productName || selectedProduct || 'advertisement')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
      a.download = `${prodSlug}-ad-${activeLayout}-${activeAspect}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      console.error('Download error:', e);
      alert('Could not export image: ' + (e.message || 'Unknown error'));
    } finally {
      setIsDownloading(false);
    }
  };

  const copyUrl = () => {
    if (!result?.posterImageUrl) return;
    navigator.clipboard.writeText(result.posterImageUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const stylesList = VISUAL_STYLES;

  const aspectRatios = [
    { id: 'square', label: '1:1 Square', desc: 'Social Media' },
    { id: 'story', label: '9:16 Story', desc: 'Instagram/WhatsApp' },
    { id: 'landscape', label: '16:9 Banner', desc: 'Website/Desktop' },
  ];

  const currentProdObj = selectedProductObj || products.find((p) => (p.title || p.name) === selectedProduct);
  const prodImage = currentProdObj ? (currentProdObj.mainImage || (currentProdObj.images && currentProdObj.images[0]) || currentProdObj.imageUrl || currentProdObj.image || null) : null;
  const prodPrice = currentProdObj ? (currentProdObj.sellingPrice || currentProdObj.price || 0) : 0;

  // Live preview of what the ad will contain based on current prompt
  const liveIntent = parsePromotionalIntent(extraNotes);
  const liveDiscountedPrice = liveIntent.discountPercentage ? calculateDiscountedPrice(prodPrice, liveIntent.discountPercentage) : null;

  return (
    <div className="min-h-[calc(100vh-8rem)] lg:h-[calc(100vh-8rem)] flex flex-col gap-6 pb-8 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            AI Marketing Suite
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Generate visual promotional posters and multi-channel campaign copy aligned with retail sales goals.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 p-1 bg-muted/60 rounded-xl border border-border shrink-0 max-w-full overflow-x-auto">
          <button
            onClick={() => setActiveTab('visual')}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap",
              activeTab === 'visual'
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <ImageIcon className="w-3.5 h-3.5 text-primary" />
            Visual Ad Studio
          </button>
          <button
            onClick={() => setActiveTab('copy')}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap",
              activeTab === 'copy'
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <MessageSquare className="w-3.5 h-3.5 text-primary" />
            Omnichannel Copy Suite
          </button>
          <button
            onClick={() => setActiveTab('recommendations')}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap",
              activeTab === 'recommendations'
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            ML Recommendations
          </button>
        </div>
      </div>

      {activeTab === 'visual' ? (
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* Left Column: Database Product Picker & AI Settings */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col min-h-[480px] lg:min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/30 flex justify-between items-center shrink-0">
            <h3 className="font-semibold flex items-center gap-2 text-sm">
              <ImageIcon className="w-4 h-4 text-primary" />
              Target Product &amp; Campaign
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary">
              Database Synced
            </span>
          </div>
          
          <form onSubmit={handleGenerate} className="flex-1 overflow-y-auto scrollbar-thin p-5 flex flex-col gap-5">
            
            {/* Product Selection Mode Switcher */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-primary" />
                Product Selection Mode
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-muted/60 rounded-lg border border-border">
                {[
                  { id: 'single', label: 'Single Product' },
                  { id: 'dual', label: 'Dual Product' },
                  { id: 'multiple', label: 'Multiple (2–5)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleProductModeChange(m.id)}
                    className={cn(
                      'py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer',
                      productMode === m.id
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {productMode === 'single' ? (
              <>
                {/* Target Product Selection */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Select Database Product
                  </label>
                  {loadingProds ? (
                    <div className="w-full px-3 py-2 bg-muted border border-border rounded-md text-sm text-muted-foreground animate-pulse">
                      Loading catalog...
                    </div>
                  ) : (
                    <CustomSelect
                      className="w-full"
                      value={selectedProduct}
                      onChange={(val) => handleProductSelect(val)}
                      placeholder="Select a database product"
                      options={products.map((p) => ({
                        value: p.title || p.name,
                        label: `${p.title || p.name} ${p.sellingPrice ? `(₹${p.sellingPrice.toLocaleString('en-IN')})` : ''}`,
                      }))}
                    />
                  )}
                </div>

                {/* Recognized Product Details Preview Card */}
                {selectedProductObj && (
                  <div className="bg-muted/40 border border-border/80 rounded-xl p-3.5 flex items-center gap-3.5 shadow-xs">
                    {prodImage ? (
                      <img
                        src={prodImage}
                        alt={selectedProductObj.title || selectedProductObj.name}
                        className="w-14 h-14 rounded-lg object-cover border border-border bg-background shrink-0"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                        <Tag className="w-6 h-6 text-primary" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold mb-0.5">
                        <Check className="w-3.5 h-3.5" /> Recognized from DB
                      </div>
                      <h4 className="text-sm font-bold text-foreground truncate">{selectedProductObj.title || selectedProductObj.name}</h4>
                      <p className="text-xs font-semibold text-primary mt-0.5">
                        ₹{(selectedProductObj.sellingPrice || selectedProductObj.price || 0).toLocaleString('en-IN')}
                        <span className="text-muted-foreground font-normal ml-2">({selectedProductObj.categoryName || selectedProductObj.category || 'General'})</span>
                      </p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                {selectedProductIds.map((pid, idx) => (
                  <ProductSelectorCard
                    key={`prod-slot-${idx}`}
                    label={`Product ${idx + 1}`}
                    products={products}
                    selectedProductId={pid}
                    excludedProductIds={selectedProductIds.filter((_, i) => i !== idx && Boolean(_))}
                    loading={loadingProds}
                    removable={productMode === 'multiple' && selectedProductIds.length > 2}
                    onSelect={(newId) => {
                      setGenError('');
                      setSelectedProductIds((prev) => prev.map((v, i) => (i === idx ? newId : v)));
                    }}
                    onRemove={() => {
                      setSelectedProductIds((prev) => prev.filter((_, i) => i !== idx));
                    }}
                  />
                ))}

                {productMode === 'multiple' && selectedProductIds.length < 5 && (
                  <button
                    type="button"
                    onClick={() => setSelectedProductIds((prev) => [...prev, ''])}
                    className="w-full py-2 px-3 rounded-lg border border-dashed border-border hover:border-primary/50 text-xs font-semibold text-muted-foreground hover:text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Product ({selectedProductIds.length}/5)
                  </button>
                )}

                {/* Live Combo Pricing Summary */}
                {(() => {
                  const chosenObjs = selectedProductIds
                    .filter(Boolean)
                    .map((id) => products.find((p) => String(p._id) === String(id)))
                    .filter(Boolean);
                  if (chosenObjs.length < 2) return null;
                  const effectiveType =
                    discountType !== 'auto'
                      ? discountType
                      : liveIntent.campaignType === 'DISCOUNT'
                      ? 'percentage'
                      : liveIntent.campaignType === 'FLAT_OFF'
                      ? 'flat'
                      : 'none';
                  const effectiveVal =
                    discountType !== 'auto'
                      ? discountValue
                      : liveIntent.discountPercentage || liveIntent.discountAmount || 0;
                  const combo = calculateComboPricing(chosenObjs, effectiveType, effectiveVal);
                  return (
                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-primary">
                        Live Combo Pricing Preview
                      </div>
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="text-muted-foreground">Original Combo Total:</span>
                        <span className={combo.savingsAmount > 0 ? 'line-through text-muted-foreground' : 'font-bold text-foreground'}>
                          {formatPrice(combo.originalComboPrice)}
                        </span>
                      </div>
                      {combo.savingsAmount > 0 && (
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            Final Combo Price ({combo.discountPercentage}% Off):
                          </span>
                          <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                            {formatPrice(combo.finalComboPrice)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Discount Configuration */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Discount Configuration
              </label>
              <div className="grid grid-cols-2 gap-2">
                <CustomSelect
                  className="w-full"
                  value={discountType}
                  onChange={(val) => setDiscountType(val)}
                  options={[
                    { value: 'auto', label: 'Auto from Prompt' },
                    { value: 'percentage', label: 'Percentage (%)' },
                    { value: 'flat', label: 'Flat Amount (₹)' },
                    { value: 'none', label: 'No Discount' },
                  ]}
                />
                {(discountType === 'percentage' || discountType === 'flat') && (
                  <input
                    type="number"
                    min="0"
                    max={discountType === 'percentage' ? 95 : undefined}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === 'percentage' ? 'e.g. 15' : 'e.g. 500'}
                    className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-md text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                )}
              </div>
            </div>

            {/* AI Image Prompt Textarea */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex justify-between items-center">
                <span>Campaign Prompt</span>
                <span className="text-[10px] text-primary font-bold">AI-Powered</span>
              </label>
              <textarea
                className="w-full px-3.5 py-3 bg-background text-foreground border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none h-28 leading-relaxed font-medium"
                placeholder='e.g. "generate a 50% discount poster" or "summer sale" or "buy one get one free"...'
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
              ></textarea>
            </div>

            {/* Live Intent Preview */}
            {extraNotes.trim() && liveIntent.campaignType !== 'GENERAL' && (
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Zap className="w-3.5 h-3.5" /> Detected Campaign Intent
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="bg-primary/10 text-primary px-2 py-0.5 rounded font-bold">
                    {liveIntent.campaignType}
                  </span>
                  {liveIntent.discountPercentage && (
                    <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded font-bold">
                      {liveIntent.discountPercentage}% OFF
                    </span>
                  )}
                  {liveIntent.discountAmount && (
                    <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded font-bold">
                      ₹{liveIntent.discountAmount} OFF
                    </span>
                  )}
                </div>
                {liveDiscountedPrice != null && prodPrice > 0 && (
                  <p className="text-xs text-muted-foreground">
                    <span className="line-through mr-2">{formatPrice(prodPrice)}</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatPrice(liveDiscountedPrice)}</span>
                  </p>
                )}
              </div>
            )}

            {/* Aspect Ratio */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Aspect Ratio
              </label>
              <div className="grid grid-cols-3 gap-2">
                {aspectRatios.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => handleAspectSelect(a.id)}
                    className={cn(
                      "py-2 px-2 rounded-lg border text-xs font-semibold transition-all text-center cursor-pointer",
                      aspectStyle === a.id
                        ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary/40"
                        : "border-border bg-background hover:bg-muted text-muted-foreground"
                    )}
                  >
                    <div>{a.label}</div>
                    <div className="text-[9px] font-normal mt-0.5 opacity-70">{a.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Layout Style */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Layout Composition
                </label>
                <span className="text-[10px] text-primary font-bold">5 Compositions</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {activeLayoutOptions.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => handleLayoutSelect(l.id)}
                    className={cn(
                      "flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-semibold transition-all text-left cursor-pointer",
                      layoutStyle === l.id
                        ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary/40"
                        : "border-border bg-background hover:bg-muted text-muted-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base shrink-0">{l.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-tight">{l.label}</div>
                        <div className="text-[10px] font-normal opacity-70 truncate">{l.desc}</div>
                      </div>
                    </div>
                    {layoutStyle === l.id && (
                      <Check className="w-3.5 h-3.5 text-primary shrink-0 ml-2" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Style */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Visual Art Style
                </label>
                <span className="text-[10px] text-primary font-bold">6 Distinct Styles</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {stylesList.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleStyleSelect(s.id)}
                    className={cn(
                      "py-2 px-2.5 rounded-lg border text-xs font-semibold transition-all text-left truncate cursor-pointer",
                      imageStyle === s.id
                        ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary/40 font-bold"
                        : "border-border bg-background hover:bg-muted text-muted-foreground"
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button & Error Display */}
            <div className="mt-auto pt-4 space-y-2.5">
              {genError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{genError}</span>
                </div>
              )}
              <button 
                type="submit" 
                disabled={isGenerating || loadingProds}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md active:scale-[0.98] text-sm cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    Generating Advertisement…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4.5 h-4.5" />
                    Generate Advertisement
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: AI Generated Advertisement Showcase */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col min-h-[480px] lg:min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden relative">
          <div className="p-4 border-b border-border bg-muted/30 flex justify-between items-center shrink-0 flex-wrap gap-2">
            <h3 className="font-semibold flex items-center gap-2 text-sm">
              <ShoppingBag className="w-4 h-4 text-purple-500" />
              AI Generated Advertisement
            </h3>
            {result && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleGenerate()}
                  disabled={isGenerating}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted border border-border hover:bg-muted/80 text-foreground text-xs font-semibold rounded-lg transition-colors"
                  title="Generate a new creative variation (same product & offer)"
                >
                  <RefreshCw className={cn("w-3.5 h-3.5", isGenerating && "animate-spin")} /> Regenerate
                </button>
                {result?.posterImageUrl && (
                <button
                  onClick={copyUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted border border-border hover:bg-muted/80 text-foreground text-xs font-semibold rounded-lg transition-colors"
                >
                  {copiedUrl ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedUrl ? 'Copied!' : 'Copy Link'}
                </button>
                )}
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-primary-foreground text-xs font-bold rounded-lg hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isDownloading ? 'Capturing...' : 'Download Image'}
                </button>
              </div>
            )}
          </div>
          
          <div className="flex-1 overflow-auto scrollbar-thin p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-muted/20 via-background to-background flex flex-col items-center justify-center">
            {!result && !isGenerating ? (
              /* ─── Empty State ─── */
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-center max-w-sm mx-auto my-auto space-y-4">
                <div className="w-20 h-20 rounded-3xl bg-muted/60 border border-border flex items-center justify-center shadow-sm">
                  <Sparkles className="w-10 h-10 text-primary/50" />
                </div>
                <h4 className="text-lg font-bold text-foreground">Ready to Generate Advertisements</h4>
                <p className="text-sm leading-relaxed">
                  Select a product, enter a campaign prompt like <span className="text-primary font-semibold">"generate a 50% discount poster"</span>, and click <span className="font-bold text-foreground">Generate Advertisement</span>.
                </p>
                <div className="grid grid-cols-2 gap-2 w-full max-w-xs text-xs">
                  <div className="bg-muted/50 border border-border rounded-lg p-2 text-center">
                    <span className="font-bold text-foreground block">✓ Exact Pricing</span>
                    <span className="text-muted-foreground">Computed from DB</span>
                  </div>
                  <div className="bg-muted/50 border border-border rounded-lg p-2 text-center">
                    <span className="font-bold text-foreground block">✓ Real Product</span>
                    <span className="text-muted-foreground">Your DB image</span>
                  </div>
                  <div className="bg-muted/50 border border-border rounded-lg p-2 text-center">
                    <span className="font-bold text-foreground block">✓ AI Background</span>
                    <span className="text-muted-foreground">Category-aware</span>
                  </div>
                  <div className="bg-muted/50 border border-border rounded-lg p-2 text-center">
                    <span className="font-bold text-foreground block">✓ Pro Layout</span>
                    <span className="text-muted-foreground">3 aspect ratios</span>
                  </div>
                </div>
              </div>
            ) : isGenerating ? (
              /* ─── Generation Progress ─── */
              <div className="h-full flex flex-col items-center justify-center space-y-6 my-auto">
                <div className="relative">
                  <div className="w-20 h-20 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                  <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-primary animate-pulse" />
                </div>
                
                {/* Multi-step progress */}
                <div className="space-y-3 w-72">
                  {GENERATION_STEPS.map((step, i) => (
                    <div
                      key={i}
                      className={cn(
                        "flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-500",
                        i < generationStep ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" :
                        i === generationStep ? "bg-primary/10 text-primary animate-pulse" :
                        "bg-muted/30 text-muted-foreground/50"
                      )}
                    >
                      <span className="text-base">{i < generationStep ? '✅' : step.icon}</span>
                      <span className="text-xs font-semibold">{step.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : result ? (
              /* ─── Advertisement Result ─── */
              <div className="w-full h-full flex flex-col items-center space-y-4 min-h-0">
                
                {/* Recognized Product Header Badge */}
                <div className="shrink-0 flex items-center justify-between bg-card border border-border px-4 py-3 rounded-xl shadow-xs w-full max-w-5xl">
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Recognized Product</span>
                    <h4 className="text-sm font-extrabold text-foreground">{result.productName}</h4>
                  </div>
                  <div className="flex items-center gap-4">
                    {result.offerText && (
                      <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-black rounded-lg">
                        {result.offerText}
                      </span>
                    )}
                    {result.originalPrice > 0 && (
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                          {result.discountedPrice != null ? 'Sale Price' : 'Price'}
                        </span>
                        <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          {result.discountedPrice != null ? (
                            <>
                              <span className="text-muted-foreground line-through mr-2 font-normal text-xs">
                                {formatPrice(result.originalPrice)}
                              </span>
                              {formatPrice(result.discountedPrice)}
                            </>
                          ) : (
                            formatPrice(result.originalPrice)
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Real-time Interactive Layout Switcher Bar */}
                <div className="shrink-0 w-full max-w-5xl bg-card border border-border px-4 py-2.5 rounded-xl shadow-xs flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mr-1">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      Layout:
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(result?.isMultiProduct ? DUAL_LAYOUT_STYLES : activeLayoutOptions).map((layout) => (
                        <button
                          key={layout.id}
                          type="button"
                          onClick={() => handleLayoutSelect(layout.id)}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                            layoutStyle === layout.id
                              ? "bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/50"
                              : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/60"
                          )}
                          title={layout.desc}
                        >
                          <span>{layout.icon}</span>
                          <span>{layout.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleShuffleLayout}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground border border-border transition-colors cursor-pointer shrink-0"
                      title="Cycle through all 5 layouts instantly"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-primary" />
                      Shuffle Layout
                    </button>
                  </div>
                </div>

                {/* Advertisement Compositor */}
                <div 
                  ref={previewContainerRef}
                  className="bg-slate-950 border border-border rounded-2xl overflow-hidden shadow-2xl relative w-full max-w-5xl flex-1 flex items-center justify-center min-h-[400px]"
                >
                  {/* Subtle non-blocking status pill while AI image loads in the background */}
                  {!bgLoaded && !bgError && (
                    <div className="absolute top-4 right-4 z-30 flex items-center gap-2.5 px-3.5 py-1.5 bg-slate-900/85 backdrop-blur-md border border-primary/30 rounded-full text-slate-100 text-xs font-medium shadow-lg pointer-events-none transition-all duration-300">
                      <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
                      <span>Enhancing visual background...</span>
                    </div>
                  )}

                  {/* Scaled Wrapper: Reserves correct DOM space for flex layout without resizing the canvas */}
                  <div style={{
                    width: ((result.aspectStyle || aspectStyle) === 'landscape' ? 1920 : 1080) * previewScale,
                    height: ((result.aspectStyle || aspectStyle) === 'story' ? 1920 : 1080) * previewScale,
                    position: 'relative',
                    overflow: 'hidden',
                  }}>
                    {/* The Canonical Canvas (exact 1080x1920 etc dimensions) scaled visually */}
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      transform: `scale(${previewScale})`,
                      transformOrigin: 'top left',
                    }}>
                      <AdvertisementCompositor
                        ref={compositorRef}
                        data={{
                          ...result,
                          dbImageUrl: result?.dbImageUrl || prodImage || null,
                          imageUrl: result?.imageUrl || prodImage || null,
                          layoutStyle: result?.layoutStyle || layoutStyle,
                          imageStyle: result?.imageStyle || imageStyle,
                          designVariation: result?.designVariation ?? designVariation,
                          aspectStyle: result?.aspectStyle || aspectStyle,
                        }}
                        bgLoaded={bgLoaded}
                        onBgLoad={() => setBgLoaded(true)}
                        onBgError={() => { setBgError(true); setBgLoaded(true); }}
                      />
                    </div>
                  </div>
                </div>

                {/* Advertisement Ready Badge */}
                {bgLoaded && (
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    Advertisement Ready — Switch layouts instantly or download high-resolution render
                  </div>
                )}

                {/* Campaign Info Footer */}
                <div className="shrink-0 bg-muted/30 border border-border p-4 rounded-xl space-y-2 text-xs w-full max-w-5xl">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Campaign Details</span>
                    <span className="text-[10px] font-bold text-primary px-2 py-0.5 bg-primary/10 rounded">
                      {result.campaignType} • {(result.aspectStyle || aspectStyle)?.toUpperCase()} • {LAYOUT_STYLES.find(l => l.id === (result.layoutStyle || layoutStyle))?.label || layoutStyle}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                    <div>
                      <span className="text-muted-foreground block">Headline</span>
                      <span className="font-bold text-foreground">{result.headline}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">CTA</span>
                      <span className="font-bold text-foreground">{result.cta}</span>
                    </div>
                    {result.offerText && (
                      <div>
                        <span className="text-muted-foreground block">Offer</span>
                        <span className="font-bold text-foreground">{result.offerText}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground block">Active Layout</span>
                      <span className="font-bold text-foreground">
                        {LAYOUT_STYLES.find(l => l.id === (result.layoutStyle || layoutStyle))?.label || layoutStyle}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Visual Style</span>
                      <span className="font-bold text-foreground capitalize">{(result.imageStyle || imageStyle)?.split(' ').slice(0, 2).join(' ')}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      ) : activeTab === 'copy' ? (
      /* ════════════════════════════════════════════════════════════════════════════
         TAB 2: OMNICHANNEL CAMPAIGN COPY SUITE
         ════════════════════════════════════════════════════════════════════════════ */
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        {/* Left Column: Copy Parameters */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col min-h-[480px] lg:min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/30 flex justify-between items-center shrink-0">
            <h3 className="font-semibold flex items-center gap-2 text-sm">
              <MessageSquare className="w-4 h-4 text-primary" />
              Campaign Copy Parameters
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary">
              AI Powered
            </span>
          </div>

          <form onSubmit={handleGenerateCopy} className="flex-1 overflow-y-auto scrollbar-thin p-5 flex flex-col gap-4">
            {/* Copy Product Selection Mode */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-primary" />
                Product Selection Mode
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-muted/60 rounded-lg border border-border">
                {[
                  { id: 'single', label: 'Single Product' },
                  { id: 'dual', label: 'Dual Product' },
                  { id: 'multiple', label: 'Multiple (2–5)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleCopyModeChange(m.id)}
                    className={cn(
                      'py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer',
                      copyProductMode === m.id
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {copyProductMode === 'single' ? (
              <ProductSelectorCard
                label="Select Product"
                products={products}
                selectedProductId={selectedProductObj?._id ? String(selectedProductObj._id) : ''}
                loading={loadingProds}
                onSelect={(newId) => {
                  const found = products.find((p) => String(p._id) === String(newId));
                  if (found) handleProductSelect(found.title || found.name);
                }}
              />
            ) : (
              <div className="space-y-3">
                {copyProductIds.map((pid, idx) => (
                  <ProductSelectorCard
                    key={`copy-prod-slot-${idx}`}
                    label={`Product ${idx + 1}`}
                    products={products}
                    selectedProductId={pid}
                    excludedProductIds={copyProductIds.filter((_, i) => i !== idx && Boolean(_))}
                    loading={loadingProds}
                    removable={copyProductMode === 'multiple' && copyProductIds.length > 2}
                    onSelect={(newId) => {
                      setCopyError('');
                      setCopyProductIds((prev) => prev.map((v, i) => (i === idx ? newId : v)));
                    }}
                    onRemove={() => {
                      setCopyProductIds((prev) => prev.filter((_, i) => i !== idx));
                    }}
                  />
                ))}

                {copyProductMode === 'multiple' && copyProductIds.length < 5 && (
                  <button
                    type="button"
                    onClick={() => setCopyProductIds((prev) => [...prev, ''])}
                    className="w-full py-2 px-3 rounded-lg border border-dashed border-border hover:border-primary/50 text-xs font-semibold text-muted-foreground hover:text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Product ({copyProductIds.length}/5)
                  </button>
                )}

                {(() => {
                  const chosenObjs = copyProductIds
                    .filter(Boolean)
                    .map((id) => products.find((p) => String(p._id) === String(id)))
                    .filter(Boolean);
                  if (chosenObjs.length < 2) return null;
                  const combo = calculateComboPricing(chosenObjs, 'percentage', Number(copyForm.discountValue) || 0);
                  return (
                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Combo Original Total:</span>
                        <span className={combo.savingsAmount > 0 ? 'line-through text-muted-foreground' : 'font-bold'}>
                          {formatPrice(combo.originalComboPrice)}
                        </span>
                      </div>
                      {combo.savingsAmount > 0 && (
                        <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                          <span>Final Combo Price ({combo.discountPercentage}% Off):</span>
                          <span>{formatPrice(combo.finalComboPrice)}</span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Campaign Objective */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Campaign Objective
              </label>
              <CustomSelect
                className="w-full"
                value={copyForm.objective}
                onChange={(val) => setCopyForm({ ...copyForm, objective: val })}
                options={[
                  { value: 'increase_sales', label: 'General Sales Boost' },
                  { value: 'clear_stock', label: 'Clear Slow-Moving Stock' },
                  { value: 'festival_promo', label: 'Festival / Holiday Promotion' },
                  { value: 'new_launch', label: 'New Product Arrival' },
                  { value: 'margin_push', label: 'High Margin Premium Push' },
                ]}
              />
            </div>

            {/* Festival / Event Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Associated Event / Festival
              </label>
              <input
                type="text"
                placeholder="e.g. Diwali Sale, Weekend BOGO"
                value={copyForm.festivalName}
                onChange={(e) => setCopyForm({ ...copyForm, festivalName: e.target.value })}
                className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Discount Value (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={copyForm.discountValue}
                  onChange={(e) => setCopyForm({ ...copyForm, discountValue: e.target.value })}
                  className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Target Group
                </label>
                <input
                  type="text"
                  placeholder="e.g. Regular Customers"
                  value={copyForm.targetCustomerGroup}
                  onChange={(e) => setCopyForm({ ...copyForm, targetCustomerGroup: e.target.value })}
                  className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            {copyError && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{copyError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isGeneratingCopy}
              className="mt-2 w-full py-2.5 px-4 bg-primary text-primary-foreground font-semibold rounded-lg text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className={cn("w-4 h-4", isGeneratingCopy && "animate-spin")} />
              {isGeneratingCopy ? 'Generating Copy...' : 'Generate Multi-Channel Copy'}
            </button>
          </form>
        </div>

        {/* Right Column: Previews & Copy Actions */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col min-h-[480px] lg:min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/30 flex justify-between items-center shrink-0">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Generated Campaign Collateral
            </h3>
            {copyResult && (
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Ready to Broadcast
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
            {isGeneratingCopy ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 py-16">
                <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-muted-foreground">Drafting high-conversion copy for WhatsApp, SMS, Email & Socials...</p>
              </div>
            ) : !copyResult ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-muted-foreground min-h-[300px]">
                <MessageSquare className="w-12 h-12 mb-3 opacity-20" />
                <h4 className="font-medium text-foreground text-base">No campaign copy generated yet</h4>
                <p className="text-xs max-w-sm mt-1">
                  Select a product and configure parameters on the left, then click generate to get tailored copy across all retail touchpoints.
                </p>
              </div>
            ) : (
              <>
                {/* Campaign Header */}
                <div className="p-4 rounded-xl border border-primary/20 bg-primary/5">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-base text-foreground">{copyResult.campaignTitle}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">{copyResult.campaignDescription}</p>
                    </div>
                    {copyResult.callToAction && (
                      <span className="px-2.5 py-1 rounded bg-primary text-primary-foreground text-xs font-bold shrink-0">
                        CTA: {copyResult.callToAction}
                      </span>
                    )}
                  </div>
                </div>

                {/* WhatsApp Message */}
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Broadcast
                    </span>
                    <button
                      onClick={() => copyToClipboard(copyResult.whatsappMessage, 'wa')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      {copiedKey === 'wa' ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'wa' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="p-3 bg-background rounded-lg border border-border text-xs text-foreground font-mono whitespace-pre-line leading-relaxed">
                    {copyResult.whatsappMessage}
                  </div>
                </div>

                {/* SMS Blast */}
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                      <Send className="w-3.5 h-3.5" /> SMS Blast (160 char)
                    </span>
                    <button
                      onClick={() => copyToClipboard(copyResult.smsMessage, 'sms')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      {copiedKey === 'sms' ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'sms' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="p-3 bg-background rounded-lg border border-border text-xs text-foreground font-mono leading-relaxed">
                    {copyResult.smsMessage}
                  </div>
                </div>

                {/* Email Campaign */}
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" /> Email Newsletter
                    </span>
                    <button
                      onClick={() => copyToClipboard(`Subject: ${copyResult.emailSubject}\n\n${copyResult.emailBody}`, 'email')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      {copiedKey === 'email' ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'email' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="p-3 bg-background rounded-lg border border-border space-y-2 text-xs">
                    <div className="font-semibold text-foreground border-b border-border pb-1">
                      Subject: {copyResult.emailSubject}
                    </div>
                    <div
                      className="text-muted-foreground prose prose-sm max-w-none text-xs leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: copyResult.emailBody }}
                    />
                  </div>
                </div>

                {/* Social Media & Banner */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-muted/20 rounded-lg border border-border space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold uppercase text-muted-foreground">Social Caption</span>
                      <button
                        onClick={() => copyToClipboard(copyResult.shortCaption || copyResult.longCaption, 'social')}
                        className="text-xs text-primary hover:underline flex items-center gap-1"
                      >
                        {copiedKey === 'social' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="text-xs text-foreground">{copyResult.shortCaption || copyResult.longCaption}</p>
                  </div>

                  <div className="p-3 bg-muted/20 rounded-lg border border-border space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold uppercase text-muted-foreground">Store Banner Headline</span>
                      <button
                        onClick={() => copyToClipboard(copyResult.bannerText, 'banner')}
                        className="text-xs text-primary hover:underline flex items-center gap-1"
                      >
                        {copiedKey === 'banner' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="text-xs text-foreground font-semibold">{copyResult.bannerText}</p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      ) : (
      /* ════════════════════════════════════════════════════════════════════════════
         TAB 3: ML CAMPAIGN & PROMOTION RECOMMENDATIONS (Section 17)
         ════════════════════════════════════════════════════════════════════════════ */
      <div className="flex-1 flex flex-col gap-6 overflow-auto scrollbar-thin">
        <div className="p-4 rounded-xl bg-card border border-border flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-foreground">Data-Driven Campaign Opportunities</h3>
              <p className="text-xs text-muted-foreground">
                Recommendations synthesized from actual customer RFM segments and transaction-level Apriori association mining.
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
            {recommendations.length} Active Opportunities
          </span>
        </div>

        {loadingRecs ? (
          <div className="h-64 flex flex-col items-center justify-center space-y-3">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-muted-foreground">Synthesizing RFM segments and basket co-purchases...</p>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center p-8 bg-card border border-border border-dashed rounded-xl">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mb-2 opacity-60" />
            <h4 className="font-semibold text-sm">No campaign recommendations pending</h4>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              All detected product associations and RFM customer clusters have been reviewed.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col bg-card rounded-xl border border-border shadow-xs hover:shadow-md transition-shadow overflow-hidden"
              >
                <div className="p-5 flex flex-col flex-1 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                      {rec.source}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-400">
                      Suggested {rec.discount}% Off
                    </span>
                  </div>

                  <div>
                    <h4 className="font-semibold text-sm text-foreground">{rec.title}</h4>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{rec.reason}</p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-muted/40 border border-border/60 text-xs space-y-1">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">Target Audience: </span>
                      <strong className="text-foreground">{rec.targetAudience}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">Products: </span>
                      <strong className="text-foreground">{rec.products}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">Suggested Campaign: </span>
                      <span className="text-primary font-semibold">{rec.suggestedCampaign}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      const findMatch = (name) => {
                        if (!name) return null;
                        const lower = name.toLowerCase().trim();
                        return (
                          products.find((p) => (p.title || p.name || '').toLowerCase().trim() === lower) ||
                          products.find((p) => (p.title || p.name || '').toLowerCase().includes(lower))
                        );
                      };

                      const p1 = findMatch(rec.primaryProduct);
                      const p2 = findMatch(rec.secondaryProduct);

                      setGenError('');
                      setCampaignName(rec.suggestedCampaign || rec.title || '');
                      setDiscountType('percentage');
                      setDiscountValue(rec.discount || 15);
                      setRecommendationMeta({
                        recommendationId: rec.id,
                        campaignName: rec.suggestedCampaign || rec.title,
                        targetAudience: rec.targetAudience,
                        reason: rec.reason,
                        objective: 'cross_sell_bundle',
                      });

                      if (rec.secondaryProduct) {
                        setProductMode('dual');
                        setLayoutStyle('dual_spotlight');
                        setSelectedProductIds([
                          p1 ? String(p1._id) : '',
                          p2 && (!p1 || String(p2._id) !== String(p1._id)) ? String(p2._id) : '',
                        ]);
                      } else if (p1) {
                        setProductMode('single');
                        setLayoutStyle('hero-center');
                        setSelectedProduct(p1.title || p1.name);
                        setSelectedProductObj(p1);
                      }

                      setExtraNotes(
                        `Create a ${rec.suggestedCampaign || 'Festival Combo Offer'} for ${rec.products} with ${rec.discount || 15}% off. Target audience: ${rec.targetAudience}.`
                      );
                      setActiveTab('visual');
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    Visual Ad
                  </button>
                  <button
                    onClick={() => {
                      const findMatch = (name) => {
                        if (!name) return null;
                        const lower = name.toLowerCase().trim();
                        return (
                          products.find((p) => (p.title || p.name || '').toLowerCase().trim() === lower) ||
                          products.find((p) => (p.title || p.name || '').toLowerCase().includes(lower))
                        );
                      };
                      const p1 = findMatch(rec.primaryProduct);
                      const p2 = findMatch(rec.secondaryProduct);
                      setCopyError('');

                      if (rec.secondaryProduct) {
                        setCopyProductMode('dual');
                        setCopyProductIds([
                          p1 ? String(p1._id) : '',
                          p2 && (!p1 || String(p2._id) !== String(p1._id)) ? String(p2._id) : '',
                        ]);
                      } else if (p1) {
                        setCopyProductMode('single');
                        setSelectedProduct(p1.title || p1.name);
                        setSelectedProductObj(p1);
                      }

                      setCopyForm(prev => ({
                        ...prev,
                        productId: p1?._id || prev.productId,
                        productName: rec.products,
                        targetCustomerGroup: rec.targetAudience,
                        discountValue: rec.discount,
                        festivalName: rec.suggestedCampaign,
                      }));
                      setActiveTab('copy');
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-card border border-border text-foreground rounded-lg hover:bg-muted transition-colors shadow-xs cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Copy Suite
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
}