const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(endpoint, options = {}) {
  try {
    const token = localStorage.getItem('retailmind_token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const config = {
      ...options,
      headers,
    };

    if (options.body && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(errorData.message || `HTTP Error ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return await response.json();
  } catch (err) {
    console.error(`API Error on [${endpoint}]:`, err);
    throw err;
  }
}

// 0. Auth API
export const loginUserApi = (credentials) => request('/auth/login', { method: 'POST', body: credentials });
export const registerUserApi = (data) => request('/auth/register', { method: 'POST', body: data });
export const forgotPasswordApi = (data) => request('/auth/forgot-password', { method: 'POST', body: data });
export const resendResetOtpApi = (data) => request('/auth/resend-reset-otp', { method: 'POST', body: data });
export const verifyResetOtpApi = (data) => request('/auth/verify-reset-otp', { method: 'POST', body: data });
export const resetPasswordApi = (data) => request('/auth/reset-password', { method: 'POST', body: data });
export const getMeApi = () => request('/auth/me');
export const uploadProfilePhoto = (image) => request('/auth/profile-photo', { method: 'POST', body: { image } });
export const deleteProfilePhoto = () => request('/auth/profile-photo', { method: 'DELETE' });


// 1. Dashboard
export const getDashboardStats = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/dashboard${query ? `?${query}` : ''}`);
};

// 2. Products
export const getProducts = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/products${query ? `?${query}` : ''}`);
};
export const createProduct = (data) => request('/products', { method: 'POST', body: data });
export const updateProduct = (id, data) => request(`/products/${id}`, { method: 'PUT', body: data });
export const deleteProduct = (id) => request(`/products/${id}`, { method: 'DELETE' });
export const uploadProductImage = (id, image) => request(`/products/${id}/image`, { method: 'POST', body: { image } });

// 3. Categories
export const getCategories = () => request('/categories');
export const createCategory = (data) => request('/categories', { method: 'POST', body: data });
export const updateCategory = (id, data) => request(`/categories/${id}`, { method: 'PUT', body: data });
export const deleteCategory = (id) => request(`/categories/${id}`, { method: 'DELETE' });

// 4. Inventory
export const getInventoryLogs = () => request('/inventory');
export const addInventoryLog = (data) => request('/inventory', { method: 'POST', body: data });

// 5. Sales & POS
export const getSales = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/sales${query ? `?${query}` : ''}`);
};
export const createSale = (data) => request('/sales', { method: 'POST', body: data });

// 6. Customers
export const getCustomers = () => request('/customers');
export const getCustomerHistory = (id) => request(`/customers/${id}/history`);
export const createCustomer = (data) => request('/customers', { method: 'POST', body: data });
export const updateCustomer = (id, data) => request(`/customers/${id}`, { method: 'PUT', body: data });
export const deleteCustomer = (id) => request(`/customers/${id}`, { method: 'DELETE' });

// 7. Suppliers
export const getSuppliers = () => request('/suppliers');
export const getSupplierDetail = (id) => request(`/suppliers/${id}`);
export const createSupplier = (data) => request('/suppliers', { method: 'POST', body: data });
export const updateSupplier = (id, data) => request(`/suppliers/${id}`, { method: 'PUT', body: data });
export const deleteSupplier = (id) => request(`/suppliers/${id}`, { method: 'DELETE' });
export const createSupplierPortalAccount = (supplierId, data = {}) => request(`/suppliers/${supplierId}/create-portal-account`, { method: 'POST', body: data });

// 8. Purchases & Supply Chain
export const getPurchases = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/purchases${query ? `?${query}` : ''}`);
};
export const createPurchase = (data) => request('/purchases', { method: 'POST', body: data });
export const updatePurchaseStatus = (id, status) => request(`/purchases/${id}/status`, { method: 'PUT', body: { status } });
export const acknowledgePurchase = (id, data) => request(`/purchases/${id}/acknowledge`, { method: 'PUT', body: data });
export const dispatchPurchase = (id, data) => request(`/purchases/${id}/dispatch`, { method: 'PUT', body: data });
export const generateAutoRestockPOs = () => request('/purchases/auto-restock', { method: 'POST' });
export const getSupplyChainMetrics = () => request('/purchases/metrics');

// 9. AI Marketing
export const generateAICaption = (data) => request('/ai/generate-caption', { method: 'POST', body: data });
export const generateAdvertisement = (data) => request('/ai/generate-advertisement', { method: 'POST', body: data });
export const generateCampaignContent = (data) => request('/ai/generate-campaign-content', { method: 'POST', body: data });

// 10. Festivals & Campaigns
export const getFestivals = () => request('/festivals');
export const createFestival = (data) => request('/festivals', { method: 'POST', body: data });
export const updateFestival = (id, data) => request(`/festivals/${id}`, { method: 'PUT', body: data });
export const deleteFestival = (id) => request(`/festivals/${id}`, { method: 'DELETE' });
export const updateFestivalStatus = (id, status) => request(`/festivals/${id}/status`, { method: 'PUT', body: { status } });
export const generateFestivalAIStrategy = (id) => request(`/festivals/${id}/ai-strategy`, { method: 'POST' });
export const checkFestivalInventory = (id) => request(`/festivals/${id}/inventory-check`);
export const createFestivalProcurement = (id) => request(`/festivals/${id}/procurement`, { method: 'POST' });
export const getFestivalPerformance = (id) => request(`/festivals/${id}/performance`);

// 11. AI Insights & ML Intelligence Platform
export const getAIInsights = () => request('/ai/business-insights');
export const getStructuredAIInsights = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/ai/insights${query ? `?${query}` : ''}`);
};
export const getAIInsightsByCategory = (category) => request(`/ai/insights/category/${category}`);
export const generateStructuredInsights = () => request('/ai/insights/generate', { method: 'POST' });
export const updateInsightStatus = (id, status) => request(`/ai/insights/${id}/status`, { method: 'PUT', body: { status } });
export const executeInsightAction = (id) => request(`/ai/insights/${id}/action`, { method: 'POST' });
export const triggerAIAutoReplenish = () => request('/ai/auto-replenish', { method: 'POST' });
export const getAIHistory = () => request('/ai/history');

// ML Engine Endpoints
export const retrainAIModels = () => request('/ai/retrain', { method: 'POST' });
export const getAIPredictions = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/ai/predictions${query ? `?${query}` : ''}`);
};
export const getAISalesForecast = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/ai/forecasts${query ? `?${query}` : ''}`);
};
export const getAIProductDemandForecast = (productId = '', params = {}) => {
  const query = new URLSearchParams(params).toString();
  const endpoint = productId ? `/ai/products/${productId}/forecast` : '/ai/forecasts/demand';
  return request(`${endpoint}${query ? `?${query}` : ''}`);
};
export const getAICampaignForecast = (campaignId = '', params = {}) => {
  const query = new URLSearchParams(params).toString();
  const endpoint = campaignId ? `/ai/campaigns/${campaignId}/forecast` : '/ai/forecasts/campaign';
  return request(`${endpoint}${query ? `?${query}` : ''}`);
};
export const getAICustomerSegments = () => request('/ai/customers/segments');
export const getAIProductAssociations = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/ai/associations${query ? `?${query}` : ''}`);
};
export const getAIAnomalies = () => request('/ai/anomalies');
export const getAISupplierAnalysis = () => request('/ai/suppliers/analysis');
export const getAIDataHealth = () => request('/ai/health');
export const getAIModelRegistry = () => request('/ai/models');
export const getAIModelEvaluation = () => request('/ai/evaluation');


// 12. Analytics
export const getAnalytics = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/analytics${query ? `?${query}` : ''}`);
};
export const getProductPerformance = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/analytics/product-performance${query ? `?${query}` : ''}`);
};

// 13. Notifications
export const getNotifications = () => request('/notifications');
export const markNotificationRead = (id) => request(`/notifications/${id}/read`, { method: 'PUT' });
export const clearNotifications = () => request('/notifications/clear', { method: 'DELETE' });

// 14. Settings
export const getSettings = () => request('/settings');
export const updateSettings = (data) => request('/settings', { method: 'PUT', body: data });

// 15. Employee / Staff Management (Admin only)
export const getEmployees = () => request('/employees');
export const createEmployee = (data) => request('/employees', { method: 'POST', body: data });
export const updateEmployee = (id, data) => request(`/employees/${id}`, { method: 'PUT', body: data });
export const deleteEmployee = (id) => request(`/employees/${id}`, { method: 'DELETE' });
