import apiClient from "@/lib/axios";
import type {
  QuoteRequest,
  QuoteRequestWithRelations,
  QuoteRequestFilters,
} from "@/types/quote-request";
import type {
  ClaimQuoteRequestInput,
  CloseQuoteRequestInput,
  UpdateQuoteRequestInput,
} from "@/schemas/quote-request";

export const quoteRequestService = {
  async getAll(
    filters?: QuoteRequestFilters
  ): Promise<QuoteRequestWithRelations[]> {
    const { data } = await apiClient.get<QuoteRequestWithRelations[]>(
      "/quote-request",
      { params: filters }
    );
    return data;
  },

  async claim(
    id: number,
    payload: ClaimQuoteRequestInput = {}
  ): Promise<QuoteRequest> {
    const { data } = await apiClient.post<QuoteRequest>(
      `/quote-request/${id}/claim`,
      payload
    );
    return data;
  },

  async close(
    id: number,
    payload: CloseQuoteRequestInput = {}
  ): Promise<QuoteRequest> {
    const { data } = await apiClient.post<QuoteRequest>(
      `/quote-request/${id}/close`,
      payload
    );
    return data;
  },

  async update(
    id: number,
    payload: UpdateQuoteRequestInput
  ): Promise<QuoteRequest> {
    const { data } = await apiClient.put<QuoteRequest>(
      `/quote-request/${id}`,
      payload
    );
    return data;
  },
};

export default quoteRequestService;
