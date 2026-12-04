import type {
  AccountStatus,
  AttendanceType,
  AvailabilityStatus,
  ModerationStatus,
  PreferredPeriod,
  PricingType,
  RequestStatus,
  UserRole,
} from '@/types/domain';

export type QuotationStatus = 'sent' | 'accepted' | 'rejected' | 'expired';
export type ReportTargetType = 'professional' | 'service' | 'review' | 'request';
export type ReportStatus = 'open' | 'under_review' | 'resolved' | 'dismissed';

export interface Database {
  public: {
    Tables: {
      cities: {
        Row: {
          id: string;
          name: string;
          state_uf: string;
          ibge_code: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          state_uf: string;
          ibge_code?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          state_uf?: string;
          ibge_code?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      neighborhoods: {
        Row: {
          id: string;
          city_id: string;
          name: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          city_id: string;
          name: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          city_id?: string;
          name?: string;
          is_active?: boolean;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          avatar_url: string | null;
          phone: string | null;
          whatsapp: string | null;
          role: UserRole;
          account_status: AccountStatus;
          city_id: string | null;
          neighborhood_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          avatar_url?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          role?: UserRole;
          account_status?: AccountStatus;
          city_id?: string | null;
          neighborhood_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          avatar_url?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          city_id?: string | null;
          neighborhood_id?: string | null;
        };
        Relationships: [];
      };
      profile_private_data: {
        Row: {
          profile_id: string;
          cpf: string | null;
          full_address: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          profile_id: string;
          cpf?: string | null;
          full_address?: string | null;
        };
        Update: {
          cpf?: string | null;
          full_address?: string | null;
        };
        Relationships: [];
      };
      professional_profiles: {
        Row: {
          id: string;
          profile_id: string;
          display_name: string;
          avatar_url: string | null;
          cover_url: string | null;
          bio: string;
          experience_years: number | null;
          city_id: string | null;
          neighborhood_id: string | null;
          service_area_description: string;
          attendance_type: AttendanceType;
          availability_status: AvailabilityStatus;
          show_whatsapp_publicly: boolean;
          public_whatsapp: string | null;
          is_verified: boolean;
          verified_at: string | null;
          is_active: boolean;
          rating_avg: number | null;
          rating_count: number;
          profile_views: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          display_name: string;
          avatar_url?: string | null;
          cover_url?: string | null;
          bio?: string;
          experience_years?: number | null;
          city_id?: string | null;
          neighborhood_id?: string | null;
          service_area_description?: string;
          attendance_type?: AttendanceType;
          availability_status?: AvailabilityStatus;
          show_whatsapp_publicly?: boolean;
          public_whatsapp?: string | null;
          is_active?: boolean;
        };
        Update: {
          display_name?: string;
          avatar_url?: string | null;
          cover_url?: string | null;
          bio?: string;
          experience_years?: number | null;
          city_id?: string | null;
          neighborhood_id?: string | null;
          service_area_description?: string;
          attendance_type?: AttendanceType;
          availability_status?: AvailabilityStatus;
          show_whatsapp_publicly?: boolean;
          public_whatsapp?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      service_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          icon_name: string;
          description: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          icon_name?: string;
          description?: string;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          slug?: string;
          icon_name?: string;
          description?: string;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      professional_categories: {
        Row: {
          professional_id: string;
          category_id: string;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          professional_id: string;
          category_id: string;
          is_primary?: boolean;
        };
        Update: {
          is_primary?: boolean;
        };
        Relationships: [];
      };
      services: {
        Row: {
          id: string;
          professional_id: string;
          category_id: string;
          title: string;
          description: string;
          pricing_type: PricingType;
          price_cents: number | null;
          service_region: string;
          is_available: boolean;
          is_active: boolean;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          professional_id: string;
          category_id: string;
          title: string;
          description?: string;
          pricing_type?: PricingType;
          price_cents?: number | null;
          service_region?: string;
          is_available?: boolean;
          is_active?: boolean;
        };
        Update: {
          category_id?: string;
          title?: string;
          description?: string;
          pricing_type?: PricingType;
          price_cents?: number | null;
          service_region?: string;
          is_available?: boolean;
          is_active?: boolean;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      service_images: {
        Row: {
          id: string;
          service_id: string;
          professional_id: string;
          storage_path: string;
          caption: string | null;
          is_cover: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          service_id: string;
          professional_id: string;
          storage_path: string;
          caption?: string | null;
          is_cover?: boolean;
          sort_order?: number;
        };
        Update: {
          caption?: string | null;
          is_cover?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      service_requests: {
        Row: {
          id: string;
          client_id: string;
          professional_id: string;
          service_id: string | null;
          title: string;
          description: string;
          address_summary: string;
          city_id: string | null;
          neighborhood_id: string | null;
          desired_date: string | null;
          preferred_period: PreferredPeriod;
          additional_notes: string | null;
          status: RequestStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          professional_id: string;
          service_id?: string | null;
          title: string;
          description: string;
          address_summary: string;
          city_id?: string | null;
          neighborhood_id?: string | null;
          desired_date?: string | null;
          preferred_period?: PreferredPeriod;
          additional_notes?: string | null;
        };
        Update: {
          status?: RequestStatus;
          desired_date?: string | null;
          preferred_period?: PreferredPeriod;
          additional_notes?: string | null;
        };
        Relationships: [];
      };
      request_images: {
        Row: {
          id: string;
          request_id: string;
          client_id: string;
          storage_path: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          client_id: string;
          storage_path: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      request_status_history: {
        Row: {
          id: string;
          request_id: string;
          from_status: RequestStatus | null;
          to_status: RequestStatus;
          changed_by: string | null;
          note: string | null;
          created_at: string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      quotations: {
        Row: {
          id: string;
          request_id: string;
          professional_id: string;
          amount_cents: number;
          estimated_deadline: string;
          notes: string | null;
          status: QuotationStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          professional_id: string;
          amount_cents: number;
          estimated_deadline: string;
          notes?: string | null;
        };
        Update: {
          amount_cents?: number;
          estimated_deadline?: string;
          notes?: string | null;
          status?: QuotationStatus;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          request_id: string;
          client_id: string;
          professional_id: string;
          overall_rating: number;
          quality_rating: number;
          punctuality_rating: number;
          communication_rating: number;
          value_rating: number;
          comment: string | null;
          moderation_status: ModerationStatus;
          moderation_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          client_id: string;
          professional_id: string;
          overall_rating: number;
          quality_rating: number;
          punctuality_rating: number;
          communication_rating: number;
          value_rating: number;
          comment?: string | null;
        };
        Update: {
          moderation_status?: ModerationStatus;
          moderation_reason?: string | null;
        };
        Relationships: [];
      };
      review_images: {
        Row: {
          id: string;
          review_id: string;
          client_id: string;
          storage_path: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          review_id: string;
          client_id: string;
          storage_path: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      favorites: {
        Row: {
          client_id: string;
          professional_id: string;
          created_at: string;
        };
        Insert: {
          client_id: string;
          professional_id: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string;
          target_type: ReportTargetType;
          target_id: string;
          reason: string;
          description: string | null;
          status: ReportStatus;
          resolved_by: string | null;
          resolution_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          target_type: ReportTargetType;
          target_id: string;
          reason: string;
          description?: string | null;
        };
        Update: {
          status?: ReportStatus;
          resolved_by?: string | null;
          resolution_notes?: string | null;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          body: string;
          link_path: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          title: string;
          body: string;
          link_path?: string | null;
        };
        Update: {
          is_read?: boolean;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      respond_to_service_quotation: {
        Args: {
          p_request_id: string;
          p_quotation_id: string;
          p_decision: 'accepted' | 'rejected';
        };
        Returns: undefined;
      };
      cancel_service_request: {
        Args: { p_request_id: string };
        Returns: undefined;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      increment_professional_view: {
        Args: { p_professional_id: string };
        Returns: undefined;
      };
      get_public_professional_reviews: {
        Args: { p_professional_id: string };
        Returns: Array<{
          id: string;
          request_id: string;
          client_name: string;
          client_avatar_url: string | null;
          overall_rating: number;
          quality_rating: number;
          punctuality_rating: number;
          communication_rating: number;
          value_rating: number;
          comment: string | null;
          created_at: string;
          photo_urls: string[];
        }>;
      };
    };
    Enums: {
      user_role: UserRole;
      account_status: AccountStatus;
      attendance_type: AttendanceType;
      availability_status: AvailabilityStatus;
      pricing_type: PricingType;
      request_status: RequestStatus;
      preferred_period: PreferredPeriod;
      quotation_status: QuotationStatus;
      moderation_status: ModerationStatus;
      report_target_type: ReportTargetType;
      report_status: ReportStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
