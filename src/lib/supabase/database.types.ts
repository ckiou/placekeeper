
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "blocks": {
                  Row: {
                    "created_at": string,"ends_on": string,"external_uid": string | null,"id": string,"note": string | null,"organisation_id": string,"property_id": string,"reason": Database["public"]['Enums']["block_reason"],"source": Database["public"]['Enums']["booking_source"] | null,"starts_on": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ends_on": string,"external_uid"?: string | null,"id"?: string,"note"?: string | null,"organisation_id": string,"property_id": string,"reason": Database["public"]['Enums']["block_reason"],"source"?: Database["public"]['Enums']["booking_source"] | null,"starts_on": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"ends_on"?: string,"external_uid"?: string | null,"id"?: string,"note"?: string | null,"organisation_id"?: string,"property_id"?: string,"reason"?: Database["public"]['Enums']["block_reason"],"source"?: Database["public"]['Enums']["booking_source"] | null,"starts_on"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_private_details": {
                  Row: {
                    "admin_notes": string | null,"amounts_entered_at": string | null,"booking_id": string,"channel_fee_cents": number | null,"channel_fee_gst_cents": number | null,"cleaning_fee_cents": number | null,"cleaning_fee_gst_cents": number | null,"created_at": string,"gross_cents": number | null,"gross_gst_cents": number | null,"organisation_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_notes"?: string | null,"amounts_entered_at"?: string | null,"booking_id": string,"channel_fee_cents"?: number | null,"channel_fee_gst_cents"?: number | null,"cleaning_fee_cents"?: number | null,"cleaning_fee_gst_cents"?: number | null,"created_at"?: string,"gross_cents"?: number | null,"gross_gst_cents"?: number | null,"organisation_id": string,"updated_at"?: string
                  }
                  Update: {
                    "admin_notes"?: string | null,"amounts_entered_at"?: string | null,"booking_id"?: string,"channel_fee_cents"?: number | null,"channel_fee_gst_cents"?: number | null,"cleaning_fee_cents"?: number | null,"cleaning_fee_gst_cents"?: number | null,"created_at"?: string,"gross_cents"?: number | null,"gross_gst_cents"?: number | null,"organisation_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_private_details_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_private_details_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "channel_listing_id": string | null,"check_in": string,"check_out": string,"created_at": string,"currency": string,"external_uid": string | null,"guest_first_name": string | null,"guests": number | null,"id": string,"nights": number | null,"notes": string | null,"organisation_id": string,"property_id": string,"source": Database["public"]['Enums']["booking_source"],"status": Database["public"]['Enums']["booking_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel_listing_id"?: string | null,"check_in": string,"check_out": string,"created_at"?: string,"currency"?: string,"external_uid"?: string | null,"guest_first_name"?: string | null,"guests"?: number | null,"id"?: string,"nights"?: never,"notes"?: string | null,"organisation_id": string,"property_id": string,"source": Database["public"]['Enums']["booking_source"],"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string
                  }
                  Update: {
                    "channel_listing_id"?: string | null,"check_in"?: string,"check_out"?: string,"created_at"?: string,"currency"?: string,"external_uid"?: string | null,"guest_first_name"?: string | null,"guests"?: number | null,"id"?: string,"nights"?: never,"notes"?: string | null,"organisation_id"?: string,"property_id"?: string,"source"?: Database["public"]['Enums']["booking_source"],"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_channel_listing_id_fkey"
      columns: ["channel_listing_id"]
isOneToOne: false
      referencedRelation: "channel_listings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"channel_feeds": {
                  Row: {
                    "channel_listing_id": string,"consecutive_failures": number,"created_at": string,"ical_url": string | null,"last_sync_error": string | null,"last_sync_ok": boolean | null,"last_synced_at": string | null,"organisation_id": string,"provider": Database["public"]['Enums']["channel_provider"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel_listing_id": string,"consecutive_failures"?: number,"created_at"?: string,"ical_url"?: string | null,"last_sync_error"?: string | null,"last_sync_ok"?: boolean | null,"last_synced_at"?: string | null,"organisation_id": string,"provider": Database["public"]['Enums']["channel_provider"],"updated_at"?: string
                  }
                  Update: {
                    "channel_listing_id"?: string,"consecutive_failures"?: number,"created_at"?: string,"ical_url"?: string | null,"last_sync_error"?: string | null,"last_sync_ok"?: boolean | null,"last_synced_at"?: string | null,"organisation_id"?: string,"provider"?: Database["public"]['Enums']["channel_provider"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "channel_feeds_channel_listing_id_fkey"
      columns: ["channel_listing_id"]
isOneToOne: true
      referencedRelation: "channel_listings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "channel_feeds_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                },"channel_listings": {
                  Row: {
                    "active": boolean,"channel": Database["public"]['Enums']["booking_source"],"created_at": string,"id": string,"organisation_id": string,"property_id": string,"public_url": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"channel": Database["public"]['Enums']["booking_source"],"created_at"?: string,"id"?: string,"organisation_id": string,"property_id": string,"public_url"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"channel"?: Database["public"]['Enums']["booking_source"],"created_at"?: string,"id"?: string,"organisation_id"?: string,"property_id"?: string,"public_url"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "channel_listings_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "channel_listings_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "address": string | null,"admin_notes": string | null,"bedrooms": string | null,"created_at": string,"current_use": string | null,"email": string,"id": string,"message": string | null,"name": string,"notified_at": string | null,"organisation_id": string,"phone": string | null,"region": string | null,"source_page": string | null,"status": Database["public"]['Enums']["lead_status"],"submitter_hash": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"admin_notes"?: string | null,"bedrooms"?: string | null,"created_at"?: string,"current_use"?: string | null,"email": string,"id"?: string,"message"?: string | null,"name": string,"notified_at"?: string | null,"organisation_id": string,"phone"?: string | null,"region"?: string | null,"source_page"?: string | null,"status"?: Database["public"]['Enums']["lead_status"],"submitter_hash"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"admin_notes"?: string | null,"bedrooms"?: string | null,"created_at"?: string,"current_use"?: string | null,"email"?: string,"id"?: string,"message"?: string | null,"name"?: string,"notified_at"?: string | null,"organisation_id"?: string,"phone"?: string | null,"region"?: string | null,"source_page"?: string | null,"status"?: Database["public"]['Enums']["lead_status"],"submitter_hash"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                },"organisations": {
                  Row: {
                    "created_at": string,"flat_rate_credit_bps": number,"gst_number": string | null,"gst_rate_bps": number,"gst_registered": boolean,"id": string,"name": string,"statement_footer": string | null,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"flat_rate_credit_bps"?: number,"gst_number"?: string | null,"gst_rate_bps"?: number,"gst_registered"?: boolean,"id"?: string,"name": string,"statement_footer"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"flat_rate_credit_bps"?: number,"gst_number"?: string | null,"gst_rate_bps"?: number,"gst_registered"?: boolean,"id"?: string,"name"?: string,"statement_footer"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"owner_private_details": {
                  Row: {
                    "bank_account_encrypted": string | null,"created_at": string,"gst_number": string | null,"ird_number_encrypted": string | null,"organisation_id": string,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_account_encrypted"?: string | null,"created_at"?: string,"gst_number"?: string | null,"ird_number_encrypted"?: string | null,"organisation_id": string,"owner_id": string,"updated_at"?: string
                  }
                  Update: {
                    "bank_account_encrypted"?: string | null,"created_at"?: string,"gst_number"?: string | null,"ird_number_encrypted"?: string | null,"organisation_id"?: string,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "owner_private_details_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "owner_private_details_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: true
      referencedRelation: "owners"
      referencedColumns: ["id"]
    }
                  ]
                },"owners": {
                  Row: {
                    "created_at": string,"display_name": string,"email": string,"gst_registered": boolean,"id": string,"invited_at": string | null,"legal_name": string | null,"organisation_id": string,"phone": string | null,"profile_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"email": string,"gst_registered"?: boolean,"id"?: string,"invited_at"?: string | null,"legal_name"?: string | null,"organisation_id": string,"phone"?: string | null,"profile_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"email"?: string,"gst_registered"?: boolean,"id"?: string,"invited_at"?: string | null,"legal_name"?: string | null,"organisation_id"?: string,"phone"?: string | null,"profile_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "owners_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "owners_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"page_sections": {
                  Row: {
                    "created_at": string,"draft": NonNullable<Json>,"id": string,"organisation_id": string,"page": string,"published": Json | null,"published_at": string | null,"section_key": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"draft": NonNullable<Json>,"id"?: string,"organisation_id": string,"page": string,"published"?: Json | null,"published_at"?: string | null,"section_key": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"draft"?: NonNullable<Json>,"id"?: string,"organisation_id"?: string,"page"?: string,"published"?: Json | null,"published_at"?: string | null,"section_key"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "page_sections_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "page_sections_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "author_id": string | null,"body_markdown": string,"cover_image_alt": string | null,"cover_image_path": string | null,"created_at": string,"excerpt": string | null,"id": string,"organisation_id": string,"published_at": string | null,"region": string | null,"seo_description": string | null,"seo_title": string | null,"slug": string,"status": Database["public"]['Enums']["content_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body_markdown"?: string,"cover_image_alt"?: string | null,"cover_image_path"?: string | null,"created_at"?: string,"excerpt"?: string | null,"id"?: string,"organisation_id": string,"published_at"?: string | null,"region"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"body_markdown"?: string,"cover_image_alt"?: string | null,"cover_image_path"?: string | null,"created_at"?: string,"excerpt"?: string | null,"id"?: string,"organisation_id"?: string,"published_at"?: string | null,"region"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"deactivated_at": string | null,"email": string,"full_name": string | null,"id": string,"organisation_id": string,"phone": string | null,"role": Database["public"]['Enums']["app_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deactivated_at"?: string | null,"email": string,"full_name"?: string | null,"id": string,"organisation_id": string,"phone"?: string | null,"role": Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deactivated_at"?: string | null,"email"?: string,"full_name"?: string | null,"id"?: string,"organisation_id"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                },"properties": {
                  Row: {
                    "address_line": string | null,"archived_at": string | null,"bathrooms": number | null,"bedrooms": number | null,"cleaning_fee_cents": number | null,"cleaning_fee_gst_cents": number | null,"created_at": string,"featured": boolean,"highlights": (string)[],"id": string,"management_fee_bps": number | null,"name": string,"organisation_id": string,"region": string,"show_on_website": boolean,"sleeps": number | null,"slug": string,"suburb": string | null,"summary": string | null,"town": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line"?: string | null,"archived_at"?: string | null,"bathrooms"?: number | null,"bedrooms"?: number | null,"cleaning_fee_cents"?: number | null,"cleaning_fee_gst_cents"?: number | null,"created_at"?: string,"featured"?: boolean,"highlights"?: (string)[],"id"?: string,"management_fee_bps"?: number | null,"name": string,"organisation_id": string,"region": string,"show_on_website"?: boolean,"sleeps"?: number | null,"slug": string,"suburb"?: string | null,"summary"?: string | null,"town"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address_line"?: string | null,"archived_at"?: string | null,"bathrooms"?: number | null,"bedrooms"?: number | null,"cleaning_fee_cents"?: number | null,"cleaning_fee_gst_cents"?: number | null,"created_at"?: string,"featured"?: boolean,"highlights"?: (string)[],"id"?: string,"management_fee_bps"?: number | null,"name"?: string,"organisation_id"?: string,"region"?: string,"show_on_website"?: boolean,"sleeps"?: number | null,"slug"?: string,"suburb"?: string | null,"summary"?: string | null,"town"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "properties_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                },"property_access": {
                  Row: {
                    "created_at": string,"door_code_encrypted": string | null,"notes_encrypted": string | null,"organisation_id": string,"property_id": string,"updated_at": string,"wifi_password_encrypted": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"door_code_encrypted"?: string | null,"notes_encrypted"?: string | null,"organisation_id": string,"property_id": string,"updated_at"?: string,"wifi_password_encrypted"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"door_code_encrypted"?: string | null,"notes_encrypted"?: string | null,"organisation_id"?: string,"property_id"?: string,"updated_at"?: string,"wifi_password_encrypted"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_access_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "property_access_property_id_fkey"
      columns: ["property_id"]
isOneToOne: true
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"property_owners": {
                  Row: {
                    "created_at": string,"organisation_id": string,"owner_id": string,"property_id": string,"share_bps": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"organisation_id": string,"owner_id": string,"property_id": string,"share_bps"?: number
                  }
                  Update: {
                    "created_at"?: string,"organisation_id"?: string,"owner_id"?: string,"property_id"?: string,"share_bps"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_owners_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "property_owners_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "owners"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "property_owners_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"property_photos": {
                  Row: {
                    "alt_text": string,"created_at": string,"id": string,"is_cover": boolean,"organisation_id": string,"property_id": string,"sort_order": number,"storage_path": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text": string,"created_at"?: string,"id"?: string,"is_cover"?: boolean,"organisation_id": string,"property_id": string,"sort_order"?: number,"storage_path": string,"updated_at"?: string
                  }
                  Update: {
                    "alt_text"?: string,"created_at"?: string,"id"?: string,"is_cover"?: boolean,"organisation_id"?: string,"property_id"?: string,"sort_order"?: number,"storage_path"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_photos_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "property_photos_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"site_settings": {
                  Row: {
                    "contact_email": string | null,"contact_phone": string | null,"created_at": string,"office_hours": string | null,"organisation_id": string,"tagline": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"office_hours"?: string | null,"organisation_id": string,"tagline"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "contact_email"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"office_hours"?: string | null,"organisation_id"?: string,"tagline"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "site_settings_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: true
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "site_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"statement_lines": {
                  Row: {
                    "amount_cents": number,"booking_id": string | null,"created_at": string,"description": string,"gst_cents": number,"id": string,"is_manual": boolean,"line_type": Database["public"]['Enums']["statement_line_type"],"organisation_id": string,"property_id": string,"property_name": string,"sort_order": number,"statement_id": string,"stay_check_in": string | null,"stay_check_out": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"booking_id"?: string | null,"created_at"?: string,"description": string,"gst_cents"?: number,"id"?: string,"is_manual"?: boolean,"line_type": Database["public"]['Enums']["statement_line_type"],"organisation_id": string,"property_id": string,"property_name": string,"sort_order"?: number,"statement_id": string,"stay_check_in"?: string | null,"stay_check_out"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"booking_id"?: string | null,"created_at"?: string,"description"?: string,"gst_cents"?: number,"id"?: string,"is_manual"?: boolean,"line_type"?: Database["public"]['Enums']["statement_line_type"],"organisation_id"?: string,"property_id"?: string,"property_name"?: string,"sort_order"?: number,"statement_id"?: string,"stay_check_in"?: string | null,"stay_check_out"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "statement_lines_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "statement_lines_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "statement_lines_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "statement_lines_statement_id_fkey"
      columns: ["statement_id"]
isOneToOne: false
      referencedRelation: "statements"
      referencedColumns: ["id"]
    }
                  ]
                },"statements": {
                  Row: {
                    "adjustments_cents": number,"business_gst_number": string | null,"business_gst_registered": boolean,"channel_fees_cents": number,"cleaning_cents": number,"created_at": string,"emailed_at": string | null,"flat_rate_credit_bps": number,"flat_rate_credit_cents": number,"footer": string | null,"gross_cents": number,"gst_cents": number,"gst_rate_bps": number,"id": string,"issued_at": string | null,"issued_by": string | null,"management_fee_cents": number,"net_payout_cents": number,"number": string | null,"organisation_id": string,"owner_gst_registered": boolean,"owner_id": string,"owner_name": string,"pdf_path": string | null,"period_month": string,"status": Database["public"]['Enums']["statement_status"],"stays": number,"updated_at": string,"void_reason": string | null,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "adjustments_cents"?: number,"business_gst_number"?: string | null,"business_gst_registered": boolean,"channel_fees_cents"?: number,"cleaning_cents"?: number,"created_at"?: string,"emailed_at"?: string | null,"flat_rate_credit_bps": number,"flat_rate_credit_cents"?: number,"footer"?: string | null,"gross_cents"?: number,"gst_cents"?: number,"gst_rate_bps": number,"id"?: string,"issued_at"?: string | null,"issued_by"?: string | null,"management_fee_cents"?: number,"net_payout_cents"?: number,"number"?: string | null,"organisation_id": string,"owner_gst_registered": boolean,"owner_id": string,"owner_name": string,"pdf_path"?: string | null,"period_month": string,"status"?: Database["public"]['Enums']["statement_status"],"stays"?: number,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null
                  }
                  Update: {
                    "adjustments_cents"?: number,"business_gst_number"?: string | null,"business_gst_registered"?: boolean,"channel_fees_cents"?: number,"cleaning_cents"?: number,"created_at"?: string,"emailed_at"?: string | null,"flat_rate_credit_bps"?: number,"flat_rate_credit_cents"?: number,"footer"?: string | null,"gross_cents"?: number,"gst_cents"?: number,"gst_rate_bps"?: number,"id"?: string,"issued_at"?: string | null,"issued_by"?: string | null,"management_fee_cents"?: number,"net_payout_cents"?: number,"number"?: string | null,"organisation_id"?: string,"owner_gst_registered"?: boolean,"owner_id"?: string,"owner_name"?: string,"pdf_path"?: string | null,"period_month"?: string,"status"?: Database["public"]['Enums']["statement_status"],"stays"?: number,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "statements_issued_by_fkey"
      columns: ["issued_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "statements_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "statements_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "owners"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "published_page_sections": {
                  Row: {
                    "organisation_id": string,"page": string,"published": Json | null,"published_at": string | null,"section_key": string
                  }
                  ComputedFields: never
                  Insert: {
                           "organisation_id"?: string | null,"page"?: string | null,"published"?: Json | null,"published_at"?: string | null,"section_key"?: string | null
                         }
                        Update: {
                           "organisation_id"?: string | null,"page"?: string | null,"published"?: Json | null,"published_at"?: string | null,"section_key"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "page_sections_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "owner_login_status":
{ Args: Record<PropertyKey, never>; Returns: {
              "confirmed_at": string,"last_sign_in_at": string,"owner_id": string
            }[]
                           },
"team_login_status":
{ Args: Record<PropertyKey, never>; Returns: {
              "confirmed_at": string,"invited_at": string,"last_sign_in_at": string,"user_id": string
            }[]
                           }
          }
          Enums: {
            "app_role": "admin"|"owner","block_reason": "owner_stay"|"maintenance"|"channel_unavailable"|"other","booking_source": "airbnb"|"bookabach"|"trademe"|"direct"|"manual"|"other","booking_status": "confirmed"|"cancelled","channel_provider": "ical"|"mock","content_status": "draft"|"published","lead_status": "new"|"contacted"|"appraisal_booked"|"signed"|"lost","statement_line_type": "booking_income"|"channel_fee"|"cleaning"|"management_fee"|"flat_rate_credit"|"adjustment","statement_status": "draft"|"issued"|"void"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "app_role": ["admin", "owner"],"block_reason": ["owner_stay", "maintenance", "channel_unavailable", "other"],"booking_source": ["airbnb", "bookabach", "trademe", "direct", "manual", "other"],"booking_status": ["confirmed", "cancelled"],"channel_provider": ["ical", "mock"],"content_status": ["draft", "published"],"lead_status": ["new", "contacted", "appraisal_booked", "signed", "lost"],"statement_line_type": ["booking_income", "channel_fee", "cleaning", "management_fee", "flat_rate_credit", "adjustment"],"statement_status": ["draft", "issued", "void"]
          }
        }
} as const
