export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProjectType = "video" | "web";
export type VideoProvider = "youtube" | "vimeo" | "tiktok" | "facebook" | "instagram" | "twitter" | "local" | "other";
export type AspectRatio = "16:9" | "9:16" | "1:1" | "4:3" | "5:4";
export type WebPreviewMode = "iframe" | "fallback";
export type InquiryStatus = "unread" | "read" | "replied" | "archived";
export type AnalyticsEventType = "project_view" | "video_play" | "cv_download";

export interface Database {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string;
          type: ProjectType;
          title: string;
          slug: string;
          description: string;
          client_name: string | null;
          year: string | null;
          role: string | null;
          overview: string | null;
          deliverables: string[];
          project_subtype?: string | null;
          highlights?: string[];
          challenge?: string | null;
          solution?: string | null;
          impact?: string | null;
          gallery_images?: string[];
          video_url: string | null;
          video_provider: VideoProvider | null;
          video_id: string | null;
          aspect_ratio: AspectRatio;
          live_url: string | null;
          github_url: string | null;
          can_embed: boolean;
          preview_mode: WebPreviewMode | null;
          tags: string[];
          preview_image_url: string | null;
          is_published: boolean;
          published_at: string | null;
          sort_order: number;
          manual_priority: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          type: ProjectType;
          title: string;
          slug?: string;
          description?: string;
          client_name?: string | null;
          year?: string | null;
          role?: string | null;
          overview?: string | null;
          deliverables?: string[];
          project_subtype?: string | null;
          highlights?: string[];
          challenge?: string | null;
          solution?: string | null;
          impact?: string | null;
          gallery_images?: string[];
          video_url?: string | null;
          video_provider?: VideoProvider | null;
          video_id?: string | null;
          aspect_ratio?: AspectRatio;
          live_url?: string | null;
          github_url?: string | null;
          can_embed?: boolean;
          preview_mode?: WebPreviewMode | null;
          tags?: string[];
          preview_image_url?: string | null;
          is_published?: boolean;
          published_at?: string | null;
          sort_order?: number;
          manual_priority?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          type?: ProjectType;
          title?: string;
          slug?: string;
          description?: string;
          client_name?: string | null;
          year?: string | null;
          role?: string | null;
          overview?: string | null;
          deliverables?: string[];
          project_subtype?: string | null;
          highlights?: string[];
          challenge?: string | null;
          solution?: string | null;
          impact?: string | null;
          gallery_images?: string[];
          video_url?: string | null;
          video_provider?: VideoProvider | null;
          video_id?: string | null;
          aspect_ratio?: AspectRatio;
          live_url?: string | null;
          github_url?: string | null;
          can_embed?: boolean;
          preview_mode?: WebPreviewMode | null;
          tags?: string[];
          preview_image_url?: string | null;
          is_published?: boolean;
          published_at?: string | null;
          sort_order?: number;
          manual_priority?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      contact_inquiries: {
        Row: {
          id: string;
          name: string;
          email: string;
          company: string | null;
          project_type: string;
          budget_range: string | null;
          timeline: string | null;
          details: string;
          status: InquiryStatus;
          email_delivered: boolean;
          admin_notes?: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          company?: string | null;
          project_type: string;
          budget_range?: string | null;
          timeline?: string | null;
          details: string;
          status?: InquiryStatus;
          email_delivered?: boolean;
          admin_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          company?: string | null;
          project_type?: string;
          budget_range?: string | null;
          timeline?: string | null;
          details?: string;
          status?: InquiryStatus;
          email_delivered?: boolean;
          admin_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      admin_users: {
        Row: {
          id: string;
          email: string;
          role: "admin" | "superadmin";
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          role?: "admin" | "superadmin";
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          role?: "admin" | "superadmin";
          created_at?: string;
        };
        Relationships: [];
      };
      cv_documents: {
        Row: {
          id: string;
          title: string;
          file_name: string;
          storage_path: string;
          file_url: string;
          file_size: number;
          mime_type: string;
          version_label: string | null;
          is_published: boolean;
          published_at: string | null;
          uploaded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title?: string;
          file_name: string;
          storage_path: string;
          file_url?: string;
          file_size: number;
          mime_type?: string;
          version_label?: string | null;
          is_published?: boolean;
          published_at?: string | null;
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          file_name?: string;
          storage_path?: string;
          file_url?: string;
          file_size?: number;
          mime_type?: string;
          version_label?: string | null;
          is_published?: boolean;
          published_at?: string | null;
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      portfolio_analytics: {
        Row: {
          id: string;
          event_type: AnalyticsEventType;
          target_key: string;
          target_label: string | null;
          target_type: string | null;
          total_count: number;
          last_event_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_type: AnalyticsEventType;
          target_key: string;
          target_label?: string | null;
          target_type?: string | null;
          total_count?: number;
          last_event_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_type?: AnalyticsEventType;
          target_key?: string;
          target_label?: string | null;
          target_type?: string | null;
          total_count?: number;
          last_event_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      increment_portfolio_metric: {
        Args: {
          p_event_type: string;
          p_target_key: string;
          p_target_label?: string | null;
          p_target_type?: string | null;
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
