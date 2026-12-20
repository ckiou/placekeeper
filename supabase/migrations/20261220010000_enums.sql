-- Enums used across version 1. Later values (staff, tenant, channel_manager) are added
-- with `alter type ... add value` when their modules arrive.

create type public.app_role as enum ('admin', 'owner');

create type public.booking_source as enum ('airbnb', 'bookabach', 'trademe', 'direct', 'manual', 'other');

create type public.booking_status as enum ('confirmed', 'cancelled');

create type public.channel_provider as enum ('ical', 'mock');

create type public.block_reason as enum ('owner_stay', 'maintenance', 'channel_unavailable', 'other');

create type public.lead_status as enum ('new', 'contacted', 'appraisal_booked', 'signed', 'lost');

create type public.statement_status as enum ('draft', 'issued', 'void');

create type public.statement_line_type as enum (
  'booking_income', 'channel_fee', 'cleaning', 'management_fee', 'flat_rate_credit', 'adjustment'
);

create type public.content_status as enum ('draft', 'published');
