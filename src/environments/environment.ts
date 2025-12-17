const API_GATEWAY_URL = "http://localhost:8485";
const DNS_IA = "https://app.aman-ai.com";
export const environment = {
    production: false,
    API_AUTH: `${API_GATEWAY_URL}/authentication-service/api`,
    API_MAP: `${API_GATEWAY_URL}/map-service/api`,
    DNS_IA: `${DNS_IA}`,
    API_IA: 'https://ia-nadhra.aman-ai.com/ia-map/',
    API_IA_EMOTION: 'https://ia-nadhra.aman-ai.com/ia-emotion/'
};
