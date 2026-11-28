import apiClient from "@/lib/axios";
import type {
  Preventivo,
  PublicQuoteResponse,
  SignatureCertificate,
} from "@/types/preventive";

type PublicQuoteAction =
  | {
      action: "accept";
      signerName: string;
      signatureDataUrl: string;
      otpCode: string;
      acceptedTerms: boolean;
    }
  | {
      action: "reject";
      rejectionReason?: string;
    };

type PublicQuoteActionResponse = {
  preventivo: Preventivo;
  signature: SignatureCertificate;
};

export const publicPreventivoService = {
  async getByToken(id: string, token: string): Promise<PublicQuoteResponse> {
    const { data } = await apiClient.get<PublicQuoteResponse>(
      `/public/preventivo/${id}`,
      { params: { token } }
    );
    return data;
  },

  async requestOtp(
    id: string,
    token: string
  ): Promise<{ sent: boolean; maskedEmail: string }> {
    const { data } = await apiClient.post<{ sent: boolean; maskedEmail: string }>(
      `/public/preventivo/${id}/otp`,
      { token }
    );
    return data;
  },

  async respond(
    id: string,
    token: string,
    action: PublicQuoteAction
  ): Promise<PublicQuoteActionResponse> {
    const { data } = await apiClient.post<PublicQuoteActionResponse>(
      `/public/preventivo/${id}/respond`,
      { token, ...action }
    );
    return data;
  },
};

export default publicPreventivoService;
