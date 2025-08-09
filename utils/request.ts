import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  status: number;
  success: boolean;
}

export interface RequestConfig extends AxiosRequestConfig {
  retries?: number;
}

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: any;
}

type RequestInterceptor = (
  config: InternalAxiosRequestConfig,
) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>;

class RequestLibrary {
  private instance: AxiosInstance;
  private baseURL: string;
  private defaultTimeout: number = 10000;

  constructor(baseURL: string = "", timeout?: number) {
    this.baseURL = baseURL;
    if (timeout) this.defaultTimeout = timeout;

    this.instance = axios.create({
      baseURL: this.baseURL,
      timeout: this.defaultTimeout,
      headers: {
        "Content-Type": "application/json",
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.instance.interceptors.request.use(
      this.requestInterceptor.bind(this),
      this.requestErrorInterceptor.bind(this),
    );

    this.instance.interceptors.response.use(
      undefined,
      this.responseErrorInterceptor.bind(this),
    );
  }

  private requestInterceptor: RequestInterceptor = (config) => {
    console.log(`Request: ${config.method?.toUpperCase()} ${config.url}`, {
      data: config.data,
      params: config.params,
    });

    return config;
  };

  private requestErrorInterceptor = (error: AxiosError): Promise<never> => {
    console.error("Request Error:", error);
    return Promise.reject(error);
  };

  private responseErrorInterceptor = async (
    error: AxiosError,
  ): Promise<never> => {
    const { response, request } = error;

    if (response) {
      const apiError: ApiError = {
        message:
          (response.data as any)?.message || error.message || "Request failed",
        status: response.status,
        code: (response.data as any)?.code,
        details: response.data,
      };

      console.error(`API Error [${response.status}]:`, apiError);
      return Promise.reject(apiError);
    } else if (request) {
      const networkError: ApiError = {
        message: "Network error - please check your connection",
        code: "NETWORK_ERROR",
      };
      console.error("❌ Network Error:", networkError);
      return Promise.reject(networkError);
    } else {
      const unknownError: ApiError = {
        message: error.message || "An unknown error occurred",
        code: "UNKNOWN_ERROR",
      };
      console.error("❌ Unknown Error:", unknownError);
      return Promise.reject(unknownError);
    }
  };

  private async request<T = any>(
    config: RequestConfig,
  ): Promise<ApiResponse<T>> {
    try {
      const response = await this.instance.request<T>(config);

      return {
        data: response.data,
        status: response.status,
        success: true,
        message: response.statusText,
      };
    } catch (error) {
      throw error;
    }
  }

  async get<T = any>(
    url: string,
    config?: RequestConfig,
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      ...config,
      method: "GET",
      url,
    });
  }
}

export const request = new RequestLibrary();

export const api = {
  get: request.get.bind(request),
};

export type { AxiosResponse, AxiosError, AxiosRequestConfig, RequestLibrary };
