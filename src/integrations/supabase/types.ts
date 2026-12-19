export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      account_deletions: {
        Row: {
          completed_at: string | null
          created_at: string
          email_hash: string | null
          errors: NonNullable<Json>
          id: string
          purged: NonNullable<Json>
          requested_at: string
          retained: NonNullable<Json>
          user_ref: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          email_hash?: string | null
          errors?: NonNullable<Json>
          id?: string
          purged?: NonNullable<Json>
          requested_at?: string
          retained?: NonNullable<Json>
          user_ref: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          email_hash?: string | null
          errors?: NonNullable<Json>
          id?: string
          purged?: NonNullable<Json>
          requested_at?: string
          retained?: NonNullable<Json>
          user_ref?: string
        }
        Relationships: []
      }
      beta_allowlist: {
        Row: {
          created_at: string
          email: string
          id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          note?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          note?: string | null
        }
        Relationships: []
      }
      billing_events: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          kind: string
          meta: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          meta?: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      billing_retention: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          kind: string
          meta: NonNullable<Json>
          occurred_at: string
          plan: string | null
          retain_until: string | null
          user_ref: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          meta?: NonNullable<Json>
          occurred_at?: string
          plan?: string | null
          retain_until?: string | null
          user_ref: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          occurred_at?: string
          plan?: string | null
          retain_until?: string | null
          user_ref?: string
        }
        Relationships: []
      }
      brand_kits: {
        Row: {
          colors: NonNullable<Json>
          company_name: string | null
          contact_name: string | null
          created_at: string
          default_cta: string | null
          email: string | null
          font: string | null
          id: string
          intro_enabled: boolean
          is_default: boolean
          kit_type: string
          logo_url: string | null
          name: string
          outro_enabled: boolean
          phone: string | null
          profile_photo_url: string | null
          social_links: NonNullable<Json>
          updated_at: string
          user_id: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          colors?: NonNullable<Json>
          company_name?: string | null
          contact_name?: string | null
          created_at?: string
          default_cta?: string | null
          email?: string | null
          font?: string | null
          id?: string
          intro_enabled?: boolean
          is_default?: boolean
          kit_type?: string
          logo_url?: string | null
          name?: string
          outro_enabled?: boolean
          phone?: string | null
          profile_photo_url?: string | null
          social_links?: NonNullable<Json>
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          colors?: NonNullable<Json>
          company_name?: string | null
          contact_name?: string | null
          created_at?: string
          default_cta?: string | null
          email?: string | null
          font?: string | null
          id?: string
          intro_enabled?: boolean
          is_default?: boolean
          kit_type?: string
          logo_url?: string | null
          name?: string
          outro_enabled?: boolean
          phone?: string | null
          profile_photo_url?: string | null
          social_links?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: []
      }
      brand_presets: {
        Row: {
          accent_color: string | null
          company_name: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          hide_realdesigns_branding: boolean
          id: string
          is_default: boolean
          logo_url: string | null
          name: string
          primary_color: string
          updated_at: string
          user_id: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          accent_color?: string | null
          company_name: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          hide_realdesigns_branding?: boolean
          id?: string
          is_default?: boolean
          logo_url?: string | null
          name: string
          primary_color?: string
          updated_at?: string
          user_id: string
          website_url?: string | null
        }
        Update: {
          accent_color?: string | null
          company_name?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          hide_realdesigns_branding?: boolean
          id?: string
          is_default?: boolean
          logo_url?: string | null
          name?: string
          primary_color?: string
          updated_at?: string
          user_id?: string
          website_url?: string | null
        }
        Relationships: []
      }
      change_items: {
        Row: {
          action: string
          created_at: string
          csi_division: string | null
          grade: string | null
          id: string
          label: string
          material: string | null
          qty: number | null
          qty_source: string | null
          uom: string | null
          version_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          csi_division?: string | null
          grade?: string | null
          id?: string
          label: string
          material?: string | null
          qty?: number | null
          qty_source?: string | null
          uom?: string | null
          version_id: string
        }
        Update: {
          action?: string
          created_at?: string
          csi_division?: string | null
          grade?: string | null
          id?: string
          label?: string
          material?: string | null
          qty?: number | null
          qty_source?: string | null
          uom?: string | null
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "change_items_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "versions"
            referencedColumns: ["id"]
          },
        ]
      }
      cost_mappings: {
        Row: {
          grade: string
          id: string
          label: string
          material: string | null
          qty_formula: string
          unit_cost_id: string
        }
        ComputedFields: never
        Insert: {
          grade: string
          id?: string
          label: string
          material?: string | null
          qty_formula: string
          unit_cost_id: string
        }
        Update: {
          grade?: string
          id?: string
          label?: string
          material?: string | null
          qty_formula?: string
          unit_cost_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cost_mappings_unit_cost_id_fkey"
            columns: ["unit_cost_id"]
            isOneToOne: false
            referencedRelation: "unit_costs"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_accounts: {
        Row: {
          balance: number
          created_at: string
          free_day: string
          free_used_today: number
          plan: Database["public"]["Enums"]["plan_tier"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          free_day?: string
          free_used_today?: number
          plan?: Database["public"]["Enums"]["plan_tier"]
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          free_day?: string
          free_used_today?: number
          plan?: Database["public"]["Enums"]["plan_tier"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          action: Database["public"]["Enums"]["credit_action"]
          balance_after: number
          created_at: string
          delta: number
          id: string
          note: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: Database["public"]["Enums"]["credit_action"]
          balance_after: number
          created_at?: string
          delta: number
          id?: string
          note?: string | null
          user_id: string
        }
        Update: {
          action?: Database["public"]["Enums"]["credit_action"]
          balance_after?: number
          created_at?: string
          delta?: number
          id?: string
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      crm_connections: {
        Row: {
          account_name: string | null
          auto_push: boolean
          created_at: string
          credential: string
          endpoint: string | null
          id: string
          label: string | null
          last_error: string | null
          last_synced_at: string | null
          provider: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_name?: string | null
          auto_push?: boolean
          created_at?: string
          credential: string
          endpoint?: string | null
          id?: string
          label?: string | null
          last_error?: string | null
          last_synced_at?: string | null
          provider: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_name?: string | null
          auto_push?: boolean
          created_at?: string
          credential?: string
          endpoint?: string | null
          id?: string
          label?: string | null
          last_error?: string | null
          last_synced_at?: string | null
          provider?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      crm_contacts: {
        Row: {
          connection_id: string
          created_at: string
          email: string | null
          external_id: string
          id: string
          last_activity_at: string | null
          name: string | null
          phone: string | null
          stage: string | null
          tags: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connection_id: string
          created_at?: string
          email?: string | null
          external_id: string
          id?: string
          last_activity_at?: string | null
          name?: string | null
          phone?: string | null
          stage?: string | null
          tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_id?: string
          created_at?: string
          email?: string | null
          external_id?: string
          id?: string
          last_activity_at?: string | null
          name?: string | null
          phone?: string | null
          stage?: string | null
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_contacts_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "crm_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_sync_log: {
        Row: {
          action: string
          connection_id: string | null
          created_at: string
          detail: string | null
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          connection_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          status: string
          user_id: string
        }
        Update: {
          action?: string
          connection_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_sync_log_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "crm_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      export_audits: {
        Row: {
          asset_id: string | null
          classification: string
          created_at: string
          disclosure_id: string
          disclosure_text: string | null
          export_preset: string
          exported_at: string
          file_name: string | null
          id: string
          scope: string
          user_id: string
          version_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          classification: string
          created_at?: string
          disclosure_id: string
          disclosure_text?: string | null
          export_preset: string
          exported_at?: string
          file_name?: string | null
          id?: string
          scope: string
          user_id: string
          version_id?: string | null
        }
        Update: {
          asset_id?: string | null
          classification?: string
          created_at?: string
          disclosure_id?: string
          disclosure_text?: string | null
          export_preset?: string
          exported_at?: string
          file_name?: string | null
          id?: string
          scope?: string
          user_id?: string
          version_id?: string | null
        }
        Relationships: []
      }
      feedback: {
        Row: {
          app_version: string | null
          attachment_path: string | null
          body: string
          category: string
          client_timestamp: string | null
          created_at: string
          diagnostic_id: string | null
          id: string
          original_body: string | null
          page: string | null
          polished_body: string | null
          status: string
          user_id: string
          view_context: string | null
          workflow: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          attachment_path?: string | null
          body: string
          category?: string
          client_timestamp?: string | null
          created_at?: string
          diagnostic_id?: string | null
          id?: string
          original_body?: string | null
          page?: string | null
          polished_body?: string | null
          status?: string
          user_id: string
          view_context?: string | null
          workflow?: string | null
        }
        Update: {
          app_version?: string | null
          attachment_path?: string | null
          body?: string
          category?: string
          client_timestamp?: string | null
          created_at?: string
          diagnostic_id?: string | null
          id?: string
          original_body?: string | null
          page?: string | null
          polished_body?: string | null
          status?: string
          user_id?: string
          view_context?: string | null
          workflow?: string | null
        }
        Relationships: []
      }
      founding_members: {
        Row: {
          claimed_at: string
          id: string
          plan: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          plan?: string
          user_id: string
        }
        Update: {
          claimed_at?: string
          id?: string
          plan?: string
          user_id?: string
        }
        Relationships: []
      }
      listing_imports: {
        Row: {
          created_at: string
          error_code: string | null
          error_message: string | null
          id: string
          listing: NonNullable<Json>
          normalized_url: string
          photo_count: number
          photos: NonNullable<Json>
          property_id: string | null
          provider_id: string
          provider_name: string
          source_url: string
          stage: string
          status: string
          updated_at: string
          user_id: string
          video_project_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          listing?: NonNullable<Json>
          normalized_url: string
          photo_count?: number
          photos?: NonNullable<Json>
          property_id?: string | null
          provider_id: string
          provider_name: string
          source_url: string
          stage?: string
          status?: string
          updated_at?: string
          user_id: string
          video_project_id?: string | null
        }
        Update: {
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          listing?: NonNullable<Json>
          normalized_url?: string
          photo_count?: number
          photos?: NonNullable<Json>
          property_id?: string | null
          provider_id?: string
          provider_name?: string
          source_url?: string
          stage?: string
          status?: string
          updated_at?: string
          user_id?: string
          video_project_id?: string | null
        }
        Relationships: []
      }
      market_requests: {
        Row: {
          created_at: string
          email: string | null
          id: string
          note: string | null
          region: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          note?: string | null
          region: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          note?: string | null
          region?: string
          user_id?: string
        }
        Relationships: []
      }
      markets: {
        Row: {
          cbsa_code: string | null
          id: string
          labor_factor: number
          material_factor: number
          name: string
          source: string | null
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          cbsa_code?: string | null
          id?: string
          labor_factor?: number
          material_factor?: number
          name: string
          source?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          cbsa_code?: string | null
          id?: string
          labor_factor?: number
          material_factor?: number
          name?: string
          source?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      motion_clip_jobs: {
        Row: {
          charged: boolean
          created_at: string
          credits: number
          error: string | null
          id: string
          idempotency_key: string
          output_path: string | null
          payload: NonNullable<Json>
          progress: number
          provider_job_id: string | null
          quality_check: Json | null
          refunded: boolean
          source_kind: string | null
          source_label: string | null
          source_path: string | null
          status: string
          thumbnail_path: string | null
          title: string
          updated_at: string
          user_id: string
          video_project_id: string | null
        }
        ComputedFields: never
        Insert: {
          charged?: boolean
          created_at?: string
          credits?: number
          error?: string | null
          id?: string
          idempotency_key: string
          output_path?: string | null
          payload?: NonNullable<Json>
          progress?: number
          provider_job_id?: string | null
          quality_check?: Json | null
          refunded?: boolean
          source_kind?: string | null
          source_label?: string | null
          source_path?: string | null
          status?: string
          thumbnail_path?: string | null
          title?: string
          updated_at?: string
          user_id: string
          video_project_id?: string | null
        }
        Update: {
          charged?: boolean
          created_at?: string
          credits?: number
          error?: string | null
          id?: string
          idempotency_key?: string
          output_path?: string | null
          payload?: NonNullable<Json>
          progress?: number
          provider_job_id?: string | null
          quality_check?: Json | null
          refunded?: boolean
          source_kind?: string | null
          source_label?: string | null
          source_path?: string | null
          status?: string
          thumbnail_path?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_project_id?: string | null
        }
        Relationships: []
      }
      ops_error_events: {
        Row: {
          code: string
          correlation_id: string
          created_at: string
          id: string
          message: string | null
          meta: NonNullable<Json>
          operation: string
          provider: string | null
          request_id: string | null
          route: string
          severity: string
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          correlation_id: string
          created_at?: string
          id?: string
          message?: string | null
          meta?: NonNullable<Json>
          operation: string
          provider?: string | null
          request_id?: string | null
          route: string
          severity?: string
          workspace_id?: string | null
        }
        Update: {
          code?: string
          correlation_id?: string
          created_at?: string
          id?: string
          message?: string | null
          meta?: NonNullable<Json>
          operation?: string
          provider?: string | null
          request_id?: string | null
          route?: string
          severity?: string
          workspace_id?: string | null
        }
        Relationships: []
      }
      ops_idempotency: {
        Row: {
          action: string | null
          charged: number
          correlation_id: string
          created_at: string
          credit_state: string
          expires_at: string
          job_id: string | null
          key: string
          note: string | null
          result: Json | null
          state: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          charged?: number
          correlation_id: string
          created_at?: string
          credit_state?: string
          expires_at?: string
          job_id?: string | null
          key: string
          note?: string | null
          result?: Json | null
          state?: string
          user_id?: string | null
        }
        Update: {
          action?: string | null
          charged?: number
          correlation_id?: string
          created_at?: string
          credit_state?: string
          expires_at?: string
          job_id?: string | null
          key?: string
          note?: string | null
          result?: Json | null
          state?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ops_jobs: {
        Row: {
          code: string | null
          correlation_id: string
          created_at: string
          expected_ms: number
          finished_at: string | null
          id: string
          idempotency_key: string | null
          kind: string
          note: string | null
          provider: string | null
          started_at: string
          state: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          correlation_id: string
          created_at?: string
          expected_ms?: number
          finished_at?: string | null
          id?: string
          idempotency_key?: string | null
          kind: string
          note?: string | null
          provider?: string | null
          started_at?: string
          state?: string
          workspace_id: string
        }
        Update: {
          code?: string | null
          correlation_id?: string
          created_at?: string
          expected_ms?: number
          finished_at?: string | null
          id?: string
          idempotency_key?: string | null
          kind?: string
          note?: string | null
          provider?: string | null
          started_at?: string
          state?: string
          workspace_id?: string
        }
        Relationships: []
      }
      parcel_imports: {
        Row: {
          address: string
          aligned_at: string | null
          alignment: Json | null
          asset_key: string | null
          audit: NonNullable<Json>
          confidence: string
          created_at: string
          error: string | null
          export_history: NonNullable<Json>
          geometry: Json | null
          georeference: Json | null
          id: string
          jurisdiction: string | null
          license: string | null
          parcel_id: string | null
          property_id: string | null
          provider: string
          retrieved_at: string | null
          status: string
          updated_at: string
          user_id: string
          warning_accepted: boolean
        }
        ComputedFields: never
        Insert: {
          address: string
          aligned_at?: string | null
          alignment?: Json | null
          asset_key?: string | null
          audit?: NonNullable<Json>
          confidence?: string
          created_at?: string
          error?: string | null
          export_history?: NonNullable<Json>
          geometry?: Json | null
          georeference?: Json | null
          id?: string
          jurisdiction?: string | null
          license?: string | null
          parcel_id?: string | null
          property_id?: string | null
          provider: string
          retrieved_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
          warning_accepted?: boolean
        }
        Update: {
          address?: string
          aligned_at?: string | null
          alignment?: Json | null
          asset_key?: string | null
          audit?: NonNullable<Json>
          confidence?: string
          created_at?: string
          error?: string | null
          export_history?: NonNullable<Json>
          geometry?: Json | null
          georeference?: Json | null
          id?: string
          jurisdiction?: string | null
          license?: string | null
          parcel_id?: string | null
          property_id?: string | null
          provider?: string
          retrieved_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          warning_accepted?: boolean
        }
        Relationships: []
      }
      photo_batches: {
        Row: {
          batch_id: string
          completed: boolean
          created_at: string
          failure_count: number
          id: string
          kind: string
          photo_count: number
          photos: NonNullable<Json>
          property_id: string | null
          settings: NonNullable<Json>
          source_key: string | null
          success_count: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          completed?: boolean
          created_at?: string
          failure_count?: number
          id?: string
          kind: string
          photo_count?: number
          photos?: NonNullable<Json>
          property_id?: string | null
          settings?: NonNullable<Json>
          source_key?: string | null
          success_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          batch_id?: string
          completed?: boolean
          created_at?: string
          failure_count?: number
          id?: string
          kind?: string
          photo_count?: number
          photos?: NonNullable<Json>
          property_id?: string | null
          settings?: NonNullable<Json>
          source_key?: string | null
          success_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      photo_edits: {
        Row: {
          adjustments: NonNullable<Json>
          ai_ops: NonNullable<Json>
          asset_key: string
          created_at: string
          crop: Json | null
          edited_path: string | null
          editor_mode: string
          flip_h: boolean
          geometry: NonNullable<Json>
          id: string
          is_copy: boolean
          label: string | null
          modification_class: string | null
          parent_asset_key: string | null
          privacy: Json | null
          revision: number
          rotation: number
          source_path: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          adjustments?: NonNullable<Json>
          ai_ops?: NonNullable<Json>
          asset_key: string
          created_at?: string
          crop?: Json | null
          edited_path?: string | null
          editor_mode?: string
          flip_h?: boolean
          geometry?: NonNullable<Json>
          id?: string
          is_copy?: boolean
          label?: string | null
          modification_class?: string | null
          parent_asset_key?: string | null
          privacy?: Json | null
          revision?: number
          rotation?: number
          source_path: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          adjustments?: NonNullable<Json>
          ai_ops?: NonNullable<Json>
          asset_key?: string
          created_at?: string
          crop?: Json | null
          edited_path?: string | null
          editor_mode?: string
          flip_h?: boolean
          geometry?: NonNullable<Json>
          id?: string
          is_copy?: boolean
          label?: string | null
          modification_class?: string | null
          parent_asset_key?: string | null
          privacy?: Json | null
          revision?: number
          rotation?: number
          source_path?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      photo_markups: {
        Row: {
          asset_key: string
          created_at: string
          document: NonNullable<Json>
          id: string
          layer_count: number
          property_id: string | null
          requires_warning: boolean
          room_id: string | null
          source_path: string | null
          updated_at: string
          user_id: string
          version_id: string | null
          visible_disclosure: boolean
        }
        ComputedFields: never
        Insert: {
          asset_key: string
          created_at?: string
          document?: NonNullable<Json>
          id?: string
          layer_count?: number
          property_id?: string | null
          requires_warning?: boolean
          room_id?: string | null
          source_path?: string | null
          updated_at?: string
          user_id: string
          version_id?: string | null
          visible_disclosure?: boolean
        }
        Update: {
          asset_key?: string
          created_at?: string
          document?: NonNullable<Json>
          id?: string
          layer_count?: number
          property_id?: string | null
          requires_warning?: boolean
          room_id?: string | null
          source_path?: string | null
          updated_at?: string
          user_id?: string
          version_id?: string | null
          visible_disclosure?: boolean
        }
        Relationships: []
      }
      plan_requests: {
        Row: {
          created_at: string
          current_plan: Database["public"]["Enums"]["plan_tier"]
          decided_at: string | null
          id: string
          note: string | null
          requested_plan: Database["public"]["Enums"]["plan_tier"]
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_plan: Database["public"]["Enums"]["plan_tier"]
          decided_at?: string | null
          id?: string
          note?: string | null
          requested_plan: Database["public"]["Enums"]["plan_tier"]
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_plan?: Database["public"]["Enums"]["plan_tier"]
          decided_at?: string | null
          id?: string
          note?: string | null
          requested_plan?: Database["public"]["Enums"]["plan_tier"]
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      presentation_activity: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          kind: string
          meta: NonNullable<Json>
          package_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          meta?: NonNullable<Json>
          package_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          package_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presentation_activity_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "presentation_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      presentation_assets: {
        Row: {
          caption: string | null
          compare_url: string | null
          created_at: string
          id: string
          kind: string
          meta: NonNullable<Json>
          package_id: string
          section_key: string
          sort_order: number
          source_id: string | null
          title: string | null
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          compare_url?: string | null
          created_at?: string
          id?: string
          kind: string
          meta?: NonNullable<Json>
          package_id: string
          section_key: string
          sort_order?: number
          source_id?: string | null
          title?: string | null
          url?: string | null
          user_id: string
        }
        Update: {
          caption?: string | null
          compare_url?: string | null
          created_at?: string
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          package_id?: string
          section_key?: string
          sort_order?: number
          source_id?: string | null
          title?: string | null
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presentation_assets_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "presentation_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      presentation_comments: {
        Row: {
          author_name: string | null
          body: string
          created_at: string
          id: string
          link_id: string | null
          package_id: string
          section_key: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          body: string
          created_at?: string
          id?: string
          link_id?: string | null
          package_id: string
          section_key?: string | null
          user_id: string
        }
        Update: {
          author_name?: string | null
          body?: string
          created_at?: string
          id?: string
          link_id?: string | null
          package_id?: string
          section_key?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presentation_comments_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "presentation_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presentation_comments_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "presentation_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      presentation_decisions: {
        Row: {
          client_name: string | null
          created_at: string
          decision: string
          id: string
          link_id: string | null
          note: string | null
          package_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_name?: string | null
          created_at?: string
          decision: string
          id?: string
          link_id?: string | null
          note?: string | null
          package_id: string
          user_id: string
        }
        Update: {
          client_name?: string | null
          created_at?: string
          decision?: string
          id?: string
          link_id?: string | null
          note?: string | null
          package_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presentation_decisions_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "presentation_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presentation_decisions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "presentation_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      presentation_events: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          kind: string
          meta: NonNullable<Json>
          presentation_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          meta?: NonNullable<Json>
          presentation_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          presentation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presentation_events_presentation_id_fkey"
            columns: ["presentation_id"]
            isOneToOne: false
            referencedRelation: "presentations"
            referencedColumns: ["id"]
          },
        ]
      }
      presentation_links: {
        Row: {
          access_code: string | null
          created_at: string
          expires_at: string | null
          id: string
          last_viewed_at: string | null
          package_id: string
          revoked: boolean
          token: string
          user_id: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          access_code?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          last_viewed_at?: string | null
          package_id: string
          revoked?: boolean
          token?: string
          user_id: string
          view_count?: number
        }
        Update: {
          access_code?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          last_viewed_at?: string | null
          package_id?: string
          revoked?: boolean
          token?: string
          user_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "presentation_links_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "presentation_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      presentation_packages: {
        Row: {
          accent: string
          archived: boolean
          brand_preset_id: string | null
          client_email: string | null
          client_name: string | null
          cover_url: string | null
          created_at: string
          id: string
          intro: string | null
          last_activity: string | null
          last_activity_at: string | null
          last_viewed_at: string | null
          logo_url: string | null
          project_name: string | null
          property_id: string | null
          property_label: string | null
          settings: NonNullable<Json>
          status: string
          title: string
          updated_at: string
          user_id: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          accent?: string
          archived?: boolean
          brand_preset_id?: string | null
          client_email?: string | null
          client_name?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          intro?: string | null
          last_activity?: string | null
          last_activity_at?: string | null
          last_viewed_at?: string | null
          logo_url?: string | null
          project_name?: string | null
          property_id?: string | null
          property_label?: string | null
          settings?: NonNullable<Json>
          status?: string
          title: string
          updated_at?: string
          user_id: string
          view_count?: number
        }
        Update: {
          accent?: string
          archived?: boolean
          brand_preset_id?: string | null
          client_email?: string | null
          client_name?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          intro?: string | null
          last_activity?: string | null
          last_activity_at?: string | null
          last_viewed_at?: string | null
          logo_url?: string | null
          project_name?: string | null
          property_id?: string | null
          property_label?: string | null
          settings?: NonNullable<Json>
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "presentation_packages_brand_preset_id_fkey"
            columns: ["brand_preset_id"]
            isOneToOne: false
            referencedRelation: "brand_presets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presentation_packages_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      presentation_sections: {
        Row: {
          created_at: string
          hidden: boolean
          id: string
          package_id: string
          section_key: string
          sort_order: number
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hidden?: boolean
          id?: string
          package_id: string
          section_key: string
          sort_order?: number
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          hidden?: boolean
          id?: string
          package_id?: string
          section_key?: string
          sort_order?: number
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presentation_sections_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "presentation_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      presentations: {
        Row: {
          brand_accent: string | null
          brand_name: string | null
          brand_preset_id: string | null
          client_email: string | null
          client_name: string | null
          created_at: string
          decided_at: string | null
          decision_note: string | null
          excluded_lines: NonNullable<Json>
          id: string
          last_viewed_at: string | null
          line_notes: NonNullable<Json>
          reminded_at: string | null
          reminder_count: number
          status: string
          title: string
          token: string
          version_id: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          brand_accent?: string | null
          brand_name?: string | null
          brand_preset_id?: string | null
          client_email?: string | null
          client_name?: string | null
          created_at?: string
          decided_at?: string | null
          decision_note?: string | null
          excluded_lines?: NonNullable<Json>
          id?: string
          last_viewed_at?: string | null
          line_notes?: NonNullable<Json>
          reminded_at?: string | null
          reminder_count?: number
          status?: string
          title: string
          token?: string
          version_id: string
          view_count?: number
        }
        Update: {
          brand_accent?: string | null
          brand_name?: string | null
          brand_preset_id?: string | null
          client_email?: string | null
          client_name?: string | null
          created_at?: string
          decided_at?: string | null
          decision_note?: string | null
          excluded_lines?: NonNullable<Json>
          id?: string
          last_viewed_at?: string | null
          line_notes?: NonNullable<Json>
          reminded_at?: string | null
          reminder_count?: number
          status?: string
          title?: string
          token?: string
          version_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "presentations_brand_preset_id_fkey"
            columns: ["brand_preset_id"]
            isOneToOne: false
            referencedRelation: "brand_presets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presentations_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "versions"
            referencedColumns: ["id"]
          },
        ]
      }
      project_budget_items: {
        Row: {
          actual_cents: number | null
          category: string
          created_at: string
          estimated_cents: number
          id: string
          item_name: string
          notes: string | null
          property_id: string
          room_name: string
          sort_order: number
          status: string
          updated_at: string
          user_id: string
          vendor: string | null
        }
        ComputedFields: never
        Insert: {
          actual_cents?: number | null
          category?: string
          created_at?: string
          estimated_cents?: number
          id?: string
          item_name: string
          notes?: string | null
          property_id: string
          room_name?: string
          sort_order?: number
          status?: string
          updated_at?: string
          user_id: string
          vendor?: string | null
        }
        Update: {
          actual_cents?: number | null
          category?: string
          created_at?: string
          estimated_cents?: number
          id?: string
          item_name?: string
          notes?: string | null
          property_id?: string
          room_name?: string
          sort_order?: number
          status?: string
          updated_at?: string
          user_id?: string
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_budget_items_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      project_drafts: {
        Row: {
          assets: NonNullable<Json>
          audio: NonNullable<Json>
          branding: NonNullable<Json>
          builder_step: string | null
          created_at: string
          crop: NonNullable<Json>
          effects: NonNullable<Json>
          id: string
          item_order: NonNullable<Json>
          last_opened_at: string
          motion: NonNullable<Json>
          project_type: string
          property_address: string | null
          property_id: string | null
          quality: string | null
          revision: number
          rooms: NonNullable<Json>
          selected: NonNullable<Json>
          settings: NonNullable<Json>
          status: string
          title: string | null
          titles: NonNullable<Json>
          updated_at: string
          user_id: string
          video_format: string | null
          video_project_id: string | null
        }
        ComputedFields: never
        Insert: {
          assets?: NonNullable<Json>
          audio?: NonNullable<Json>
          branding?: NonNullable<Json>
          builder_step?: string | null
          created_at?: string
          crop?: NonNullable<Json>
          effects?: NonNullable<Json>
          id?: string
          item_order?: NonNullable<Json>
          last_opened_at?: string
          motion?: NonNullable<Json>
          project_type: string
          property_address?: string | null
          property_id?: string | null
          quality?: string | null
          revision?: number
          rooms?: NonNullable<Json>
          selected?: NonNullable<Json>
          settings?: NonNullable<Json>
          status?: string
          title?: string | null
          titles?: NonNullable<Json>
          updated_at?: string
          user_id: string
          video_format?: string | null
          video_project_id?: string | null
        }
        Update: {
          assets?: NonNullable<Json>
          audio?: NonNullable<Json>
          branding?: NonNullable<Json>
          builder_step?: string | null
          created_at?: string
          crop?: NonNullable<Json>
          effects?: NonNullable<Json>
          id?: string
          item_order?: NonNullable<Json>
          last_opened_at?: string
          motion?: NonNullable<Json>
          project_type?: string
          property_address?: string | null
          property_id?: string | null
          quality?: string | null
          revision?: number
          rooms?: NonNullable<Json>
          selected?: NonNullable<Json>
          settings?: NonNullable<Json>
          status?: string
          title?: string | null
          titles?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          video_format?: string | null
          video_project_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_drafts_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_drafts_video_project_id_fkey"
            columns: ["video_project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          address_line_1: string | null
          address_line_2: string | null
          address_source: string
          address_verified_at: string | null
          budget_band: string
          budget_target: number | null
          city: string | null
          country: string | null
          created_at: string
          finish_grade: string
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          normalized_address: string | null
          postal_code: string | null
          property_address: string | null
          property_id: string
          state: string | null
        }
        ComputedFields: never
        Insert: {
          address_line_1?: string | null
          address_line_2?: string | null
          address_source?: string
          address_verified_at?: string | null
          budget_band?: string
          budget_target?: number | null
          city?: string | null
          country?: string | null
          created_at?: string
          finish_grade?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          normalized_address?: string | null
          postal_code?: string | null
          property_address?: string | null
          property_id: string
          state?: string | null
        }
        Update: {
          address_line_1?: string | null
          address_line_2?: string | null
          address_source?: string
          address_verified_at?: string | null
          budget_band?: string
          budget_target?: number | null
          city?: string | null
          country?: string | null
          created_at?: string
          finish_grade?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          normalized_address?: string | null
          postal_code?: string | null
          property_address?: string | null
          property_id?: string
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      properties: {
        Row: {
          address: string
          city: string | null
          created_at: string
          design_dna: NonNullable<Json>
          id: string
          market_id: string | null
          normalized_address: string | null
          owner_id: string
          postal_code: string | null
          state: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          city?: string | null
          created_at?: string
          design_dna?: NonNullable<Json>
          id?: string
          market_id?: string | null
          normalized_address?: string | null
          owner_id?: string
          postal_code?: string | null
          state?: string | null
        }
        Update: {
          address?: string
          city?: string | null
          created_at?: string
          design_dna?: NonNullable<Json>
          id?: string
          market_id?: string | null
          normalized_address?: string | null
          owner_id?: string
          postal_code?: string | null
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "properties_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      property_media_assets: {
        Row: {
          angle_group: string | null
          approved_version_id: string | null
          batch_id: string | null
          created_at: string
          dup_group: string | null
          file_size: number | null
          file_type: string | null
          flags: string[]
          hdr_group: string | null
          height: number | null
          hidden: boolean
          id: string
          modification_class: string
          original_filename: string | null
          property_id: string | null
          property_label: string | null
          quality: NonNullable<Json>
          recommended: boolean
          room_confidence: number
          room_group: string
          sort_order: number
          source_type: string
          storage_path: string
          updated_at: string
          user_id: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          angle_group?: string | null
          approved_version_id?: string | null
          batch_id?: string | null
          created_at?: string
          dup_group?: string | null
          file_size?: number | null
          file_type?: string | null
          flags?: string[]
          hdr_group?: string | null
          height?: number | null
          hidden?: boolean
          id?: string
          modification_class?: string
          original_filename?: string | null
          property_id?: string | null
          property_label?: string | null
          quality?: NonNullable<Json>
          recommended?: boolean
          room_confidence?: number
          room_group?: string
          sort_order?: number
          source_type?: string
          storage_path: string
          updated_at?: string
          user_id: string
          width?: number | null
        }
        Update: {
          angle_group?: string | null
          approved_version_id?: string | null
          batch_id?: string | null
          created_at?: string
          dup_group?: string | null
          file_size?: number | null
          file_type?: string | null
          flags?: string[]
          hdr_group?: string | null
          height?: number | null
          hidden?: boolean
          id?: string
          modification_class?: string
          original_filename?: string | null
          property_id?: string | null
          property_label?: string | null
          quality?: NonNullable<Json>
          recommended?: boolean
          room_confidence?: number
          room_group?: string
          sort_order?: number
          source_type?: string
          storage_path?: string
          updated_at?: string
          user_id?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "property_media_assets_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_media_exports: {
        Row: {
          created_at: string
          file_count: number
          id: string
          label: string
          options: NonNullable<Json>
          preset: string
          property_id: string | null
          property_label: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_count?: number
          id?: string
          label: string
          options?: NonNullable<Json>
          preset: string
          property_id?: string | null
          property_label?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          file_count?: number
          id?: string
          label?: string
          options?: NonNullable<Json>
          preset?: string
          property_id?: string | null
          property_label?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_media_exports_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_media_versions: {
        Row: {
          approved: boolean
          archived: boolean
          asset_id: string
          created_at: string
          id: string
          kind: string
          label: string
          modification_class: string
          ops: NonNullable<Json>
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          archived?: boolean
          asset_id: string
          created_at?: string
          id?: string
          kind?: string
          label: string
          modification_class?: string
          ops?: NonNullable<Json>
          storage_path: string
          user_id: string
        }
        Update: {
          approved?: boolean
          archived?: boolean
          asset_id?: string
          created_at?: string
          id?: string
          kind?: string
          label?: string
          modification_class?: string
          ops?: NonNullable<Json>
          storage_path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_media_versions_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "property_media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          ceiling_ht_in: number | null
          created_at: string
          dims_confirmed_at: string | null
          dims_source: string | null
          floor_area_sf: number | null
          id: string
          name: string
          perimeter_lf: number | null
          project_id: string
          room_type: string
          source_path: string | null
          updated_at: string
          wall_area_sf: number | null
        }
        ComputedFields: never
        Insert: {
          ceiling_ht_in?: number | null
          created_at?: string
          dims_confirmed_at?: string | null
          dims_source?: string | null
          floor_area_sf?: number | null
          id?: string
          name: string
          perimeter_lf?: number | null
          project_id: string
          room_type: string
          source_path?: string | null
          updated_at?: string
          wall_area_sf?: number | null
        }
        Update: {
          ceiling_ht_in?: number | null
          created_at?: string
          dims_confirmed_at?: string | null
          dims_source?: string | null
          floor_area_sf?: number | null
          id?: string
          name?: string
          perimeter_lf?: number | null
          project_id?: string
          room_type?: string
          source_path?: string | null
          updated_at?: string
          wall_area_sf?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rooms_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      scene_clips: {
        Row: {
          animate_id: string
          approved: boolean
          approved_at: string | null
          cancelled_at: string | null
          completed_at: string | null
          created_at: string
          credits_charged: number
          credits_refunded: number
          disclosure: string | null
          error_message: string | null
          heartbeat_at: string
          id: string
          idempotency_key: string | null
          last_checked_at: string | null
          orientation: string
          progress: number
          prompt: string
          provider: string
          provider_job_id: string | null
          provider_payload: NonNullable<Json>
          retry_count: number
          room_name: string | null
          scene_id: string | null
          scene_key: string | null
          seconds: number
          size: string
          source_path: string | null
          source_version: string
          status: string
          storage_path: string | null
          thumbnail_path: string | null
          updated_at: string
          user_id: string
          video_project_id: string | null
        }
        ComputedFields: never
        Insert: {
          animate_id: string
          approved?: boolean
          approved_at?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          credits_charged?: number
          credits_refunded?: number
          disclosure?: string | null
          error_message?: string | null
          heartbeat_at?: string
          id?: string
          idempotency_key?: string | null
          last_checked_at?: string | null
          orientation?: string
          progress?: number
          prompt: string
          provider?: string
          provider_job_id?: string | null
          provider_payload?: NonNullable<Json>
          retry_count?: number
          room_name?: string | null
          scene_id?: string | null
          scene_key?: string | null
          seconds?: number
          size?: string
          source_path?: string | null
          source_version?: string
          status?: string
          storage_path?: string | null
          thumbnail_path?: string | null
          updated_at?: string
          user_id: string
          video_project_id?: string | null
        }
        Update: {
          animate_id?: string
          approved?: boolean
          approved_at?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          credits_charged?: number
          credits_refunded?: number
          disclosure?: string | null
          error_message?: string | null
          heartbeat_at?: string
          id?: string
          idempotency_key?: string | null
          last_checked_at?: string | null
          orientation?: string
          progress?: number
          prompt?: string
          provider?: string
          provider_job_id?: string | null
          provider_payload?: NonNullable<Json>
          retry_count?: number
          room_name?: string | null
          scene_id?: string | null
          scene_key?: string | null
          seconds?: number
          size?: string
          source_path?: string | null
          source_version?: string
          status?: string
          storage_path?: string | null
          thumbnail_path?: string | null
          updated_at?: string
          user_id?: string
          video_project_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scene_clips_scene_id_fkey"
            columns: ["scene_id"]
            isOneToOne: false
            referencedRelation: "video_scenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scene_clips_video_project_id_fkey"
            columns: ["video_project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      scene_start_end: {
        Row: {
          aspect: string | null
          clip_id: string | null
          clip_path: string | null
          created_at: string
          credit_cost: number
          credits_charged: number
          credits_reserved: number
          disclosure: string | null
          end_asset_id: string | null
          end_crop: string
          end_path: string | null
          error_message: string | null
          generation_mode: string
          id: string
          motion_preset: string
          progress: number
          prompt: string | null
          provider_job_id: string | null
          scene_id: string | null
          scene_key: string
          seconds: number
          start_asset_id: string | null
          start_crop: string
          start_path: string
          status: string
          transition_duration: number
          transition_type: string
          updated_at: string
          user_id: string
          video_project_id: string
        }
        ComputedFields: never
        Insert: {
          aspect?: string | null
          clip_id?: string | null
          clip_path?: string | null
          created_at?: string
          credit_cost?: number
          credits_charged?: number
          credits_reserved?: number
          disclosure?: string | null
          end_asset_id?: string | null
          end_crop?: string
          end_path?: string | null
          error_message?: string | null
          generation_mode?: string
          id?: string
          motion_preset?: string
          progress?: number
          prompt?: string | null
          provider_job_id?: string | null
          scene_id?: string | null
          scene_key: string
          seconds?: number
          start_asset_id?: string | null
          start_crop?: string
          start_path: string
          status?: string
          transition_duration?: number
          transition_type?: string
          updated_at?: string
          user_id: string
          video_project_id: string
        }
        Update: {
          aspect?: string | null
          clip_id?: string | null
          clip_path?: string | null
          created_at?: string
          credit_cost?: number
          credits_charged?: number
          credits_reserved?: number
          disclosure?: string | null
          end_asset_id?: string | null
          end_crop?: string
          end_path?: string | null
          error_message?: string | null
          generation_mode?: string
          id?: string
          motion_preset?: string
          progress?: number
          prompt?: string | null
          provider_job_id?: string | null
          scene_id?: string | null
          scene_key?: string
          seconds?: number
          start_asset_id?: string | null
          start_crop?: string
          start_path?: string
          status?: string
          transition_duration?: number
          transition_type?: string
          updated_at?: string
          user_id?: string
          video_project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scene_start_end_clip_id_fkey"
            columns: ["clip_id"]
            isOneToOne: false
            referencedRelation: "scene_clips"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scene_start_end_scene_id_fkey"
            columns: ["scene_id"]
            isOneToOne: false
            referencedRelation: "video_scenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scene_start_end_video_project_id_fkey"
            columns: ["video_project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      scope_lines: {
        Row: {
          change_item_id: string | null
          csi_division: string | null
          description: string
          id: string
          is_fallback: boolean
          labor_high: number | null
          labor_low: number | null
          line_high: number
          line_low: number
          material_high: number | null
          material_low: number | null
          price_source: string
          qty: number
          scope_id: string
          trade: string | null
          uom: string
        }
        ComputedFields: never
        Insert: {
          change_item_id?: string | null
          csi_division?: string | null
          description: string
          id?: string
          is_fallback?: boolean
          labor_high?: number | null
          labor_low?: number | null
          line_high: number
          line_low: number
          material_high?: number | null
          material_low?: number | null
          price_source: string
          qty: number
          scope_id: string
          trade?: string | null
          uom: string
        }
        Update: {
          change_item_id?: string | null
          csi_division?: string | null
          description?: string
          id?: string
          is_fallback?: boolean
          labor_high?: number | null
          labor_low?: number | null
          line_high?: number
          line_low?: number
          material_high?: number | null
          material_low?: number | null
          price_source?: string
          qty?: number
          scope_id?: string
          trade?: string | null
          uom?: string
        }
        Relationships: [
          {
            foreignKeyName: "scope_lines_change_item_id_fkey"
            columns: ["change_item_id"]
            isOneToOne: false
            referencedRelation: "change_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scope_lines_scope_id_fkey"
            columns: ["scope_id"]
            isOneToOne: false
            referencedRelation: "scopes"
            referencedColumns: ["id"]
          },
        ]
      }
      scopes: {
        Row: {
          budget_fit: string | null
          computed_at: string
          contingency_pct: number
          id: string
          layout_conf: string
          market_id: string
          matched_pct: number | null
          pricing_conf: string
          total_high: number
          total_low: number
          version_id: string
        }
        ComputedFields: never
        Insert: {
          budget_fit?: string | null
          computed_at?: string
          contingency_pct?: number
          id?: string
          layout_conf: string
          market_id: string
          matched_pct?: number | null
          pricing_conf: string
          total_high: number
          total_low: number
          version_id: string
        }
        Update: {
          budget_fit?: string | null
          computed_at?: string
          contingency_pct?: number
          id?: string
          layout_conf?: string
          market_id?: string
          matched_pct?: number | null
          pricing_conf?: string
          total_high?: number
          total_low?: number
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scopes_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scopes_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "versions"
            referencedColumns: ["id"]
          },
        ]
      }
      signup_profiles: {
        Row: {
          company: string | null
          completed: boolean
          created_at: string
          crm_pushed_at: string | null
          email: string | null
          full_name: string | null
          how_heard: string | null
          how_heard_detail: string | null
          listings_per_year: string | null
          marketing_opt_in: boolean
          phone: string | null
          primary_goal: string | null
          role: string | null
          skipped: boolean
          team_size: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          completed?: boolean
          created_at?: string
          crm_pushed_at?: string | null
          email?: string | null
          full_name?: string | null
          how_heard?: string | null
          how_heard_detail?: string | null
          listings_per_year?: string | null
          marketing_opt_in?: boolean
          phone?: string | null
          primary_goal?: string | null
          role?: string | null
          skipped?: boolean
          team_size?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company?: string | null
          completed?: boolean
          created_at?: string
          crm_pushed_at?: string | null
          email?: string | null
          full_name?: string | null
          how_heard?: string | null
          how_heard_detail?: string | null
          listings_per_year?: string | null
          marketing_opt_in?: boolean
          phone?: string | null
          primary_goal?: string | null
          role?: string | null
          skipped?: boolean
          team_size?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      style_overrides: {
        Row: {
          aliases: string[] | null
          category: string | null
          created_at: string
          display_name: string | null
          generation_prompt: string | null
          is_custom: boolean
          is_featured: boolean | null
          is_hidden: boolean
          negative_prompt: string | null
          preview_image: string | null
          project_types: string[] | null
          provider_map: NonNullable<Json>
          short_description: string | null
          sort_order: number | null
          style_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[] | null
          category?: string | null
          created_at?: string
          display_name?: string | null
          generation_prompt?: string | null
          is_custom?: boolean
          is_featured?: boolean | null
          is_hidden?: boolean
          negative_prompt?: string | null
          preview_image?: string | null
          project_types?: string[] | null
          provider_map?: NonNullable<Json>
          short_description?: string | null
          sort_order?: number | null
          style_id: string
          updated_at?: string
        }
        Update: {
          aliases?: string[] | null
          category?: string | null
          created_at?: string
          display_name?: string | null
          generation_prompt?: string | null
          is_custom?: boolean
          is_featured?: boolean | null
          is_hidden?: boolean
          negative_prompt?: string | null
          preview_image?: string | null
          project_types?: string[] | null
          provider_map?: NonNullable<Json>
          short_description?: string | null
          sort_order?: number | null
          style_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          last_refill_on: string | null
          next_refill_on: string | null
          period_end: string | null
          period_start: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          last_refill_on?: string | null
          next_refill_on?: string | null
          period_end?: string | null
          period_start?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          source?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          last_refill_on?: string | null
          next_refill_on?: string | null
          period_end?: string | null
          period_start?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      team_invites: {
        Row: {
          accepted_at: string | null
          accepted_user_id: string | null
          created_at: string
          email: string
          id: string
          owner_id: string
          role: string
          status: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          created_at?: string
          email: string
          id?: string
          owner_id: string
          role?: string
          status?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          created_at?: string
          email?: string
          id?: string
          owner_id?: string
          role?: string
          status?: string
        }
        Relationships: []
      }
      unit_costs: {
        Row: {
          csi_division: string
          description: string
          effective_on: string
          grade: string
          id: string
          item_code: string
          labor_high: number | null
          labor_low: number | null
          material_high: number | null
          material_low: number | null
          n_samples: number | null
          source: string
          source_ref: string | null
          uom: string
        }
        ComputedFields: never
        Insert: {
          csi_division: string
          description: string
          effective_on?: string
          grade?: string
          id?: string
          item_code: string
          labor_high?: number | null
          labor_low?: number | null
          material_high?: number | null
          material_low?: number | null
          n_samples?: number | null
          source: string
          source_ref?: string | null
          uom: string
        }
        Update: {
          csi_division?: string
          description?: string
          effective_on?: string
          grade?: string
          id?: string
          item_code?: string
          labor_high?: number | null
          labor_low?: number | null
          material_high?: number | null
          material_low?: number | null
          n_samples?: number | null
          source?: string
          source_ref?: string | null
          uom?: string
        }
        Relationships: []
      }
      user_favorites: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_kind?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      versions: {
        Row: {
          after_path: string | null
          before_path: string
          created_at: string
          created_by: string | null
          gen_model: string | null
          gen_params: Json | null
          id: string
          room_id: string
          status: string
          style: string | null
          version_no: number
        }
        ComputedFields: never
        Insert: {
          after_path?: string | null
          before_path: string
          created_at?: string
          created_by?: string | null
          gen_model?: string | null
          gen_params?: Json | null
          id?: string
          room_id: string
          status?: string
          style?: string | null
          version_no: number
        }
        Update: {
          after_path?: string | null
          before_path?: string
          created_at?: string
          created_by?: string | null
          gen_model?: string | null
          gen_params?: Json | null
          id?: string
          room_id?: string
          status?: string
          style?: string | null
          version_no?: number
        }
        Relationships: [
          {
            foreignKeyName: "versions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      video_audio: {
        Row: {
          beat_sync: boolean
          captions_enabled: boolean
          created_at: string
          id: string
          music_track_id: string | null
          music_volume: number
          narration_script: string | null
          narration_type: string
          narration_url: string | null
          presentation_style: string
          updated_at: string
          user_id: string
          video_project_id: string
          voice_id: string | null
        }
        ComputedFields: never
        Insert: {
          beat_sync?: boolean
          captions_enabled?: boolean
          created_at?: string
          id?: string
          music_track_id?: string | null
          music_volume?: number
          narration_script?: string | null
          narration_type?: string
          narration_url?: string | null
          presentation_style?: string
          updated_at?: string
          user_id: string
          video_project_id: string
          voice_id?: string | null
        }
        Update: {
          beat_sync?: boolean
          captions_enabled?: boolean
          created_at?: string
          id?: string
          music_track_id?: string | null
          music_volume?: number
          narration_script?: string | null
          narration_type?: string
          narration_url?: string | null
          presentation_style?: string
          updated_at?: string
          user_id?: string
          video_project_id?: string
          voice_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "video_audio_video_project_id_fkey"
            columns: ["video_project_id"]
            isOneToOne: true
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      video_presentation_feedback: {
        Row: {
          created_at: string
          id: string
          kind: string
          note: string | null
          share_link_id: string
          user_id: string
          visitor_email: string | null
          visitor_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          share_link_id: string
          user_id: string
          visitor_email?: string | null
          visitor_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          share_link_id?: string
          user_id?: string
          visitor_email?: string | null
          visitor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "video_presentation_feedback_share_link_id_fkey"
            columns: ["share_link_id"]
            isOneToOne: false
            referencedRelation: "video_share_links"
            referencedColumns: ["id"]
          },
        ]
      }
      video_projects: {
        Row: {
          address_line_1: string | null
          address_line_2: string | null
          address_source: string
          address_verified_at: string | null
          brand_kit_id: string | null
          branding: NonNullable<Json>
          builder_step: string | null
          city: string | null
          country: string | null
          created_at: string
          design_version_id: string | null
          disclosure: NonNullable<Json>
          draft_state: NonNullable<Json>
          error_message: string | null
          formats: NonNullable<Json>
          id: string
          last_opened_at: string
          latitude: number | null
          length_preset: string
          longitude: number | null
          modification_log: NonNullable<Json>
          motion: string
          normalized_address: string | null
          postal_code: string | null
          property_address: string | null
          property_id: string | null
          property_label: string | null
          room_id: string | null
          settings: NonNullable<Json>
          source_type: string
          state: string | null
          status: string
          template_id: string | null
          title: string
          title_touched: boolean
          transition: string
          updated_at: string
          user_id: string
          video_type: string
        }
        ComputedFields: never
        Insert: {
          address_line_1?: string | null
          address_line_2?: string | null
          address_source?: string
          address_verified_at?: string | null
          brand_kit_id?: string | null
          branding?: NonNullable<Json>
          builder_step?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          design_version_id?: string | null
          disclosure?: NonNullable<Json>
          draft_state?: NonNullable<Json>
          error_message?: string | null
          formats?: NonNullable<Json>
          id?: string
          last_opened_at?: string
          latitude?: number | null
          length_preset?: string
          longitude?: number | null
          modification_log?: NonNullable<Json>
          motion?: string
          normalized_address?: string | null
          postal_code?: string | null
          property_address?: string | null
          property_id?: string | null
          property_label?: string | null
          room_id?: string | null
          settings?: NonNullable<Json>
          source_type?: string
          state?: string | null
          status?: string
          template_id?: string | null
          title?: string
          title_touched?: boolean
          transition?: string
          updated_at?: string
          user_id: string
          video_type?: string
        }
        Update: {
          address_line_1?: string | null
          address_line_2?: string | null
          address_source?: string
          address_verified_at?: string | null
          brand_kit_id?: string | null
          branding?: NonNullable<Json>
          builder_step?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          design_version_id?: string | null
          disclosure?: NonNullable<Json>
          draft_state?: NonNullable<Json>
          error_message?: string | null
          formats?: NonNullable<Json>
          id?: string
          last_opened_at?: string
          latitude?: number | null
          length_preset?: string
          longitude?: number | null
          modification_log?: NonNullable<Json>
          motion?: string
          normalized_address?: string | null
          postal_code?: string | null
          property_address?: string | null
          property_id?: string | null
          property_label?: string | null
          room_id?: string | null
          settings?: NonNullable<Json>
          source_type?: string
          state?: string | null
          status?: string
          template_id?: string | null
          title?: string
          title_touched?: boolean
          transition?: string
          updated_at?: string
          user_id?: string
          video_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_projects_brand_kit_id_fkey"
            columns: ["brand_kit_id"]
            isOneToOne: false
            referencedRelation: "brand_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_projects_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      video_render_jobs: {
        Row: {
          cancel_requested: boolean
          completed_at: string | null
          created_at: string
          credits_charged: number
          credits_refunded: number
          error_message: string | null
          heartbeat_at: string
          id: string
          output_formats: string[]
          progress: number
          provider: string
          provider_job_id: string | null
          quality: string | null
          scene_count: number
          stage: string | null
          started_at: string | null
          status: string
          updated_at: string
          user_id: string
          video_project_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_requested?: boolean
          completed_at?: string | null
          created_at?: string
          credits_charged?: number
          credits_refunded?: number
          error_message?: string | null
          heartbeat_at?: string
          id?: string
          output_formats?: string[]
          progress?: number
          provider?: string
          provider_job_id?: string | null
          quality?: string | null
          scene_count?: number
          stage?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
          video_project_id: string
        }
        Update: {
          cancel_requested?: boolean
          completed_at?: string | null
          created_at?: string
          credits_charged?: number
          credits_refunded?: number
          error_message?: string | null
          heartbeat_at?: string
          id?: string
          output_formats?: string[]
          progress?: number
          provider?: string
          provider_job_id?: string | null
          quality?: string | null
          scene_count?: number
          stage?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          video_project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_render_jobs_video_project_id_fkey"
            columns: ["video_project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      video_scenes: {
        Row: {
          animate_id: string | null
          caption: string | null
          clip_id: string | null
          compare_path: string | null
          created_at: string
          crop_data: NonNullable<Json>
          disclosure_type: string | null
          disclosures: NonNullable<Json>
          duration: number
          effect_id: string | null
          effect_intensity: number
          enhancement_level: string
          exterior_effect: string | null
          generation_status: string
          id: string
          immersive_effect: string | null
          labels: NonNullable<Json>
          look: string | null
          motion: string
          motion_level: string
          original_path: string | null
          room_name: string | null
          scene_role: string | null
          scene_type: string
          sequence: number
          source_asset_id: string | null
          source_path: string | null
          source_version_id: string | null
          transition: string
          use_clip: boolean
          user_id: string
          video_project_id: string
        }
        ComputedFields: never
        Insert: {
          animate_id?: string | null
          caption?: string | null
          clip_id?: string | null
          compare_path?: string | null
          created_at?: string
          crop_data?: NonNullable<Json>
          disclosure_type?: string | null
          disclosures?: NonNullable<Json>
          duration?: number
          effect_id?: string | null
          effect_intensity?: number
          enhancement_level?: string
          exterior_effect?: string | null
          generation_status?: string
          id?: string
          immersive_effect?: string | null
          labels?: NonNullable<Json>
          look?: string | null
          motion?: string
          motion_level?: string
          original_path?: string | null
          room_name?: string | null
          scene_role?: string | null
          scene_type?: string
          sequence?: number
          source_asset_id?: string | null
          source_path?: string | null
          source_version_id?: string | null
          transition?: string
          use_clip?: boolean
          user_id: string
          video_project_id: string
        }
        Update: {
          animate_id?: string | null
          caption?: string | null
          clip_id?: string | null
          compare_path?: string | null
          created_at?: string
          crop_data?: NonNullable<Json>
          disclosure_type?: string | null
          disclosures?: NonNullable<Json>
          duration?: number
          effect_id?: string | null
          effect_intensity?: number
          enhancement_level?: string
          exterior_effect?: string | null
          generation_status?: string
          id?: string
          immersive_effect?: string | null
          labels?: NonNullable<Json>
          look?: string | null
          motion?: string
          motion_level?: string
          original_path?: string | null
          room_name?: string | null
          scene_role?: string | null
          scene_type?: string
          sequence?: number
          source_asset_id?: string | null
          source_path?: string | null
          source_version_id?: string | null
          transition?: string
          use_clip?: boolean
          user_id?: string
          video_project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_scenes_clip_id_fkey"
            columns: ["clip_id"]
            isOneToOne: false
            referencedRelation: "scene_clips"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_scenes_video_project_id_fkey"
            columns: ["video_project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      video_share_links: {
        Row: {
          allow_download: boolean
          approval_enabled: boolean
          comments_enabled: boolean
          created_at: string
          expires_at: string | null
          headline: string | null
          id: string
          mobile_layout: string
          page_title: string | null
          password_hash: string | null
          presentation_type: string
          privacy_type: string
          sections: NonNullable<Json>
          show_budget: boolean
          show_products: boolean
          show_project_details: boolean
          slug: string | null
          token: string
          user_id: string
          video_project_id: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          allow_download?: boolean
          approval_enabled?: boolean
          comments_enabled?: boolean
          created_at?: string
          expires_at?: string | null
          headline?: string | null
          id?: string
          mobile_layout?: string
          page_title?: string | null
          password_hash?: string | null
          presentation_type?: string
          privacy_type?: string
          sections?: NonNullable<Json>
          show_budget?: boolean
          show_products?: boolean
          show_project_details?: boolean
          slug?: string | null
          token: string
          user_id: string
          video_project_id: string
          view_count?: number
        }
        Update: {
          allow_download?: boolean
          approval_enabled?: boolean
          comments_enabled?: boolean
          created_at?: string
          expires_at?: string | null
          headline?: string | null
          id?: string
          mobile_layout?: string
          page_title?: string | null
          password_hash?: string | null
          presentation_type?: string
          privacy_type?: string
          sections?: NonNullable<Json>
          show_budget?: boolean
          show_products?: boolean
          show_project_details?: boolean
          slug?: string | null
          token?: string
          user_id?: string
          video_project_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "video_share_links_video_project_id_fkey"
            columns: ["video_project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      video_transitions: {
        Row: {
          created_at: string
          credits_charged: number
          credits_released: number
          credits_reserved: number
          duration_ms: number
          error_message: string | null
          from_key: string
          from_scene_id: string | null
          generated_clip_path: string | null
          generation_job_id: string | null
          id: string
          progress: number
          provider: string | null
          provider_job_id: string | null
          settings: NonNullable<Json>
          status: string
          to_key: string
          to_scene_id: string | null
          type: string
          updated_at: string
          user_id: string
          video_project_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits_charged?: number
          credits_released?: number
          credits_reserved?: number
          duration_ms?: number
          error_message?: string | null
          from_key: string
          from_scene_id?: string | null
          generated_clip_path?: string | null
          generation_job_id?: string | null
          id?: string
          progress?: number
          provider?: string | null
          provider_job_id?: string | null
          settings?: NonNullable<Json>
          status?: string
          to_key: string
          to_scene_id?: string | null
          type?: string
          updated_at?: string
          user_id: string
          video_project_id: string
        }
        Update: {
          created_at?: string
          credits_charged?: number
          credits_released?: number
          credits_reserved?: number
          duration_ms?: number
          error_message?: string | null
          from_key?: string
          from_scene_id?: string | null
          generated_clip_path?: string | null
          generation_job_id?: string | null
          id?: string
          progress?: number
          provider?: string | null
          provider_job_id?: string | null
          settings?: NonNullable<Json>
          status?: string
          to_key?: string
          to_scene_id?: string | null
          type?: string
          updated_at?: string
          user_id?: string
          video_project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_transitions_from_scene_id_fkey"
            columns: ["from_scene_id"]
            isOneToOne: false
            referencedRelation: "video_scenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_transitions_to_scene_id_fkey"
            columns: ["to_scene_id"]
            isOneToOne: false
            referencedRelation: "video_scenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_transitions_video_project_id_fkey"
            columns: ["video_project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      video_variants: {
        Row: {
          aspect_ratio: string
          brand_kit_id: string | null
          created_at: string
          credit_cost: number
          duration: number | null
          id: string
          output_path: string | null
          render_status: string
          resolution: string | null
          thumbnail_path: string | null
          user_id: string
          version_type: string
          video_project_id: string
        }
        ComputedFields: never
        Insert: {
          aspect_ratio?: string
          brand_kit_id?: string | null
          created_at?: string
          credit_cost?: number
          duration?: number | null
          id?: string
          output_path?: string | null
          render_status?: string
          resolution?: string | null
          thumbnail_path?: string | null
          user_id: string
          version_type?: string
          video_project_id: string
        }
        Update: {
          aspect_ratio?: string
          brand_kit_id?: string | null
          created_at?: string
          credit_cost?: number
          duration?: number | null
          id?: string
          output_path?: string | null
          render_status?: string
          resolution?: string | null
          thumbnail_path?: string | null
          user_id?: string
          version_type?: string
          video_project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_variants_brand_kit_id_fkey"
            columns: ["brand_kit_id"]
            isOneToOne: false
            referencedRelation: "brand_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_variants_video_project_id_fkey"
            columns: ["video_project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      watched_sites: {
        Row: {
          attestation_text: string
          attestation_version: string
          attested_at: string
          created_at: string
          host: string
          id: string
          last_checked_at: string | null
          new_listing_mode: string
          period: string
          robots_ok: boolean
          site_url: string
          status: string
          updated_at: string
          user_id: string
          video_type: string
          watch_since: string | null
        }
        ComputedFields: never
        Insert: {
          attestation_text: string
          attestation_version?: string
          attested_at?: string
          created_at?: string
          host: string
          id?: string
          last_checked_at?: string | null
          new_listing_mode?: string
          period?: string
          robots_ok?: boolean
          site_url: string
          status?: string
          updated_at?: string
          user_id: string
          video_type?: string
          watch_since?: string | null
        }
        Update: {
          attestation_text?: string
          attestation_version?: string
          attested_at?: string
          created_at?: string
          host?: string
          id?: string
          last_checked_at?: string | null
          new_listing_mode?: string
          period?: string
          robots_ok?: boolean
          site_url?: string
          status?: string
          updated_at?: string
          user_id?: string
          video_type?: string
          watch_since?: string | null
        }
        Relationships: []
      }
      webinar_bonus_claims: {
        Row: {
          claimed_at: string
          credits: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          credits: number
          user_id: string
        }
        Update: {
          claimed_at?: string
          credits?: number
          user_id?: string
        }
        Relationships: []
      }
      webinar_registrations: {
        Row: {
          created_at: string
          email: string
          first_name: string
          id: string
          role: string
          session: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          first_name: string
          id?: string
          role: string
          session: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          role?: string
          session?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_plan_request: {
        Args: {
          _plan: Database["public"]["Enums"]["plan_tier"]
          _user_id: string
        }
        Returns: Json
      }
      add_presentation_comment: {
        Args: { _body: string; _name: string; _section: string; _token: string }
        Returns: Json
      }
      cancel_plan_request: { Args: Record<PropertyKey, never>; Returns: Json }
      claim_webinar_bonus: { Args: { _user_id: string }; Returns: Json }
      credit_cost: {
        Args: { _action: Database["public"]["Enums"]["credit_action"] }
        Returns: number
      }
      decide_presentation_share: {
        Args: {
          _decision: string
          _name: string
          _note: string
          _token: string
        }
        Returns: Json
      }
      ensure_credit_account: {
        Args: { _user_id: string }
        Returns: {
          balance: number
          created_at: string
          free_day: string
          free_used_today: number
          plan: Database["public"]["Enums"]["plan_tier"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "credit_accounts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      founding_members_claimed: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_presentation_share: {
        Args: { _code?: string; _token: string }
        Returns: Json
      }
      get_shared_presentation: { Args: { _token: string }; Returns: Json }
      grant_credits: {
        Args: {
          _action?: Database["public"]["Enums"]["credit_action"]
          _amount: number
          _note?: string
          _user_id: string
        }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_workspace_access: { Args: { _owner: string }; Returns: boolean }
      plan_monthly_credits: {
        Args: { _plan: Database["public"]["Enums"]["plan_tier"] }
        Returns: number
      }
      plan_rank: {
        Args: { _plan: Database["public"]["Enums"]["plan_tier"] }
        Returns: number
      }
      record_presentation_reminder: {
        Args: { _id: string }
        Returns: undefined
      }
      record_presentation_share_view: {
        Args: { _token: string }
        Returns: undefined
      }
      record_presentation_view: { Args: { _token: string }; Returns: undefined }
      replace_presentation_children: {
        Args: { _assets: Json; _package_id: string; _sections: Json }
        Returns: Json
      }
      request_plan_change: {
        Args: { _plan: Database["public"]["Enums"]["plan_tier"] }
        Returns: Json
      }
      respond_to_presentation: {
        Args: {
          _decision: string
          _excluded?: Json
          _line_notes?: Json
          _note?: string
          _token: string
        }
        Returns: Json
      }
      restore_free_design: {
        Args: { _note?: string; _user_id: string }
        Returns: Json
      }
      set_subscription_cancel: { Args: { _cancel: boolean }; Returns: Json }
      spend_credits: {
        Args: {
          _action: Database["public"]["Enums"]["credit_action"]
          _note?: string
          _user_id: string
        }
        Returns: Json
      }
      storage_policy_report: {
        Args: Record<PropertyKey, never>
        Returns: {
          bucket: string
          cmd: string
          policyname: string
        }[]
      }
      sync_subscription: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      credit_action:
        | "design"
        | "scope"
        | "plan_3d"
        | "video"
        | "topup"
        | "grant"
        | "refund"
      plan_tier: "free" | "starter" | "pro" | "studio"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      credit_action: [
        "design",
        "scope",
        "plan_3d",
        "video",
        "topup",
        "grant",
        "refund",
      ],
      plan_tier: ["free", "starter", "pro", "studio"],
    },
  },
} as const
