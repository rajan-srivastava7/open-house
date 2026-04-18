const getToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('authToken');
  }
  return null;
};

export const api = async (url, options = {}) => {
  const token = getToken();

  const customOptions = { ...options };
  customOptions.headers = { ...customOptions.headers };

  if (token) {
    customOptions.headers['Authorization'] = `Bearer ${token}`;
  }

  if (customOptions.body && typeof customOptions.body === 'object') {
    customOptions.headers['Content-Type'] = 'application/json';
    customOptions.body = JSON.stringify(customOptions.body);
  }

  const response = await fetch(url, customOptions);
  const contentType = response.headers.get("content-type");

  if (contentType && (contentType.includes("text/csv") || contentType.includes("application/octet-stream"))) {
    return response; 
  }

  if (contentType && contentType.includes("application/json")) {
    const result = await response.json().catch(() => null);
    return result;
  }

  return response;
};
