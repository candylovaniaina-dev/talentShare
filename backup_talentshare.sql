--
-- PostgreSQL database dump
--

\restrict nbBlhSC7uS6s1NkMEOKXjuMGHIE3zjfBegJOFR2DrOfrzFrhcEkhnKcHvPRoQ7e

-- Dumped from database version 16.15
-- Dumped by pg_dump version 16.16 (Debian 16.16-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: applications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.applications (
    id bigint NOT NULL,
    job_offer_id bigint NOT NULL,
    professional_profile_id bigint NOT NULL,
    portfolio_id bigint,
    cover_letter text,
    cv_path character varying(255),
    status character varying(255) DEFAULT 'sent'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    viewed_at timestamp(0) without time zone,
    shortlisted_at timestamp(0) without time zone,
    interview_at timestamp(0) without time zone,
    decided_at timestamp(0) without time zone,
    recruiter_notes text,
    interview_link character varying(255),
    interview_timezone character varying(255) DEFAULT 'Indian/Antananarivo'::character varying NOT NULL,
    interview_reminder_sent boolean DEFAULT false NOT NULL,
    CONSTRAINT applications_status_check CHECK (((status)::text = ANY ((ARRAY['sent'::character varying, 'viewed'::character varying, 'shortlisted'::character varying, 'interview'::character varying, 'accepted'::character varying, 'rejected'::character varying])::text[])))
);


ALTER TABLE public.applications OWNER TO postgres;

--
-- Name: applications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.applications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.applications_id_seq OWNER TO postgres;

--
-- Name: applications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.applications_id_seq OWNED BY public.applications.id;


--
-- Name: availability_windows; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.availability_windows (
    id bigint NOT NULL,
    professional_profile_id bigint NOT NULL,
    start_at date NOT NULL,
    end_at date NOT NULL,
    status character varying(255) DEFAULT 'available'::character varying NOT NULL,
    workload_percent smallint DEFAULT '100'::smallint NOT NULL,
    remote boolean DEFAULT false NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    workload_unit character varying(255) DEFAULT 'percentage'::character varying NOT NULL,
    workload_value integer DEFAULT 100 NOT NULL,
    type character varying(255) DEFAULT 'part_time'::character varying NOT NULL,
    location_type character varying(255) DEFAULT 'onsite'::character varying NOT NULL,
    location_city character varying(100),
    notes text,
    is_recurring boolean DEFAULT false NOT NULL,
    recurrence_pattern character varying(50),
    deleted_at timestamp(0) without time zone,
    CONSTRAINT availability_windows_location_type_check CHECK (((location_type)::text = ANY ((ARRAY['onsite'::character varying, 'remote'::character varying, 'hybrid'::character varying])::text[]))),
    CONSTRAINT availability_windows_status_check CHECK (((status)::text = ANY ((ARRAY['available'::character varying, 'partially_available'::character varying, 'unavailable'::character varying, 'on_mission'::character varying])::text[]))),
    CONSTRAINT availability_windows_type_check CHECK (((type)::text = ANY ((ARRAY['full_time'::character varying, 'part_time'::character varying, 'freelance'::character varying, 'internship'::character varying, 'mission'::character varying])::text[]))),
    CONSTRAINT availability_windows_workload_unit_check CHECK (((workload_unit)::text = ANY ((ARRAY['percentage'::character varying, 'hours_per_week'::character varying, 'days_per_week'::character varying])::text[])))
);


ALTER TABLE public.availability_windows OWNER TO postgres;

--
-- Name: availability_windows_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.availability_windows_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.availability_windows_id_seq OWNER TO postgres;

--
-- Name: availability_windows_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.availability_windows_id_seq OWNED BY public.availability_windows.id;


--
-- Name: cache; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cache (
    key character varying(255) NOT NULL,
    value text NOT NULL,
    expiration bigint NOT NULL
);


ALTER TABLE public.cache OWNER TO postgres;

--
-- Name: cache_locks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cache_locks (
    key character varying(255) NOT NULL,
    owner character varying(255) NOT NULL,
    expiration bigint NOT NULL
);


ALTER TABLE public.cache_locks OWNER TO postgres;

--
-- Name: certifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.certifications (
    id bigint NOT NULL,
    professional_profile_id bigint NOT NULL,
    name character varying(150) NOT NULL,
    issuing_organization character varying(150) NOT NULL,
    issue_date date NOT NULL,
    credential_url character varying(255),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.certifications OWNER TO postgres;

--
-- Name: certifications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.certifications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.certifications_id_seq OWNER TO postgres;

--
-- Name: certifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.certifications_id_seq OWNED BY public.certifications.id;


--
-- Name: companies; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.companies (
    id bigint NOT NULL,
    owner_user_id bigint NOT NULL,
    name character varying(180) NOT NULL,
    slug character varying(220) NOT NULL,
    description text,
    industry character varying(100),
    size character varying(50),
    country character varying(100),
    city character varying(100),
    address character varying(255),
    latitude numeric(10,7),
    longitude numeric(10,7),
    website character varying(255),
    logo_path character varying(255),
    is_verified boolean DEFAULT false NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    deleted_at timestamp(0) without time zone
);


ALTER TABLE public.companies OWNER TO postgres;

--
-- Name: companies_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.companies_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.companies_id_seq OWNER TO postgres;

--
-- Name: companies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.companies_id_seq OWNED BY public.companies.id;


--
-- Name: company_members; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.company_members (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    user_id bigint NOT NULL,
    role character varying(255) DEFAULT 'member'::character varying NOT NULL,
    status character varying(255) DEFAULT 'active'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    deleted_at timestamp(0) without time zone,
    CONSTRAINT company_members_role_check CHECK (((role)::text = ANY ((ARRAY['owner'::character varying, 'admin'::character varying, 'member'::character varying, 'viewer'::character varying])::text[]))),
    CONSTRAINT company_members_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'inactive'::character varying])::text[])))
);


ALTER TABLE public.company_members OWNER TO postgres;

--
-- Name: company_members_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.company_members_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.company_members_id_seq OWNER TO postgres;

--
-- Name: company_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.company_members_id_seq OWNED BY public.company_members.id;


--
-- Name: conversation_participants; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.conversation_participants (
    id bigint NOT NULL,
    conversation_id bigint NOT NULL,
    user_id bigint NOT NULL,
    last_read_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    is_archived boolean DEFAULT false NOT NULL
);


ALTER TABLE public.conversation_participants OWNER TO postgres;

--
-- Name: conversation_participants_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.conversation_participants_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.conversation_participants_id_seq OWNER TO postgres;

--
-- Name: conversation_participants_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.conversation_participants_id_seq OWNED BY public.conversation_participants.id;


--
-- Name: conversations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.conversations (
    id bigint NOT NULL,
    subject_type character varying(255),
    subject_id bigint,
    title character varying(180),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.conversations OWNER TO postgres;

--
-- Name: conversations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.conversations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.conversations_id_seq OWNER TO postgres;

--
-- Name: conversations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.conversations_id_seq OWNED BY public.conversations.id;


--
-- Name: document_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.document_history (
    id bigint NOT NULL,
    document_id bigint NOT NULL,
    user_id bigint,
    action character varying(50) NOT NULL,
    old_value character varying(255),
    new_value character varying(255),
    notes text,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.document_history OWNER TO postgres;

--
-- Name: document_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.document_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.document_history_id_seq OWNER TO postgres;

--
-- Name: document_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.document_history_id_seq OWNED BY public.document_history.id;


--
-- Name: document_versions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.document_versions (
    id bigint NOT NULL,
    document_id bigint NOT NULL,
    version_number integer NOT NULL,
    file_path character varying(255) NOT NULL,
    original_name character varying(255) NOT NULL,
    mime_type character varying(255),
    size bigint DEFAULT '0'::bigint NOT NULL,
    notes text,
    uploaded_by bigint NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.document_versions OWNER TO postgres;

--
-- Name: document_versions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.document_versions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.document_versions_id_seq OWNER TO postgres;

--
-- Name: document_versions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.document_versions_id_seq OWNED BY public.document_versions.id;


--
-- Name: documents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.documents (
    id bigint NOT NULL,
    documentable_type character varying(255) NOT NULL,
    documentable_id bigint NOT NULL,
    uploaded_by bigint NOT NULL,
    type character varying(255) DEFAULT 'other'::character varying NOT NULL,
    file_path character varying(255) NOT NULL,
    version smallint DEFAULT '1'::smallint NOT NULL,
    status character varying(255) DEFAULT 'draft'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    original_name character varying(255),
    mime_type character varying(100),
    size bigint,
    document_type character varying(50) DEFAULT 'attachment'::character varying NOT NULL,
    current_version integer DEFAULT 1 NOT NULL,
    expires_at timestamp(0) without time zone,
    signed_at timestamp(0) without time zone,
    signed_by bigint,
    notes text,
    deleted_at timestamp(0) without time zone,
    CONSTRAINT documents_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'pending'::character varying, 'signed'::character varying, 'final'::character varying, 'archived'::character varying, 'expired'::character varying, 'cancelled'::character varying])::text[]))),
    CONSTRAINT documents_type_check CHECK (((type)::text = ANY ((ARRAY['contract'::character varying, 'agreement'::character varying, 'invoice'::character varying, 'quote'::character varying, 'attachment'::character varying, 'other'::character varying])::text[])))
);


ALTER TABLE public.documents OWNER TO postgres;

--
-- Name: documents_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.documents_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.documents_id_seq OWNER TO postgres;

--
-- Name: documents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.documents_id_seq OWNED BY public.documents.id;


--
-- Name: educations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.educations (
    id bigint NOT NULL,
    professional_profile_id bigint NOT NULL,
    institution character varying(150) NOT NULL,
    degree character varying(150) NOT NULL,
    field_of_study character varying(150),
    start_date date NOT NULL,
    end_date date,
    is_current boolean DEFAULT false NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    study_level character varying(255),
    is_young_talent boolean DEFAULT false NOT NULL
);


ALTER TABLE public.educations OWNER TO postgres;

--
-- Name: educations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.educations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.educations_id_seq OWNER TO postgres;

--
-- Name: educations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.educations_id_seq OWNED BY public.educations.id;


--
-- Name: employees; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.employees (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    user_id bigint,
    "position" character varying(255),
    status character varying(255) DEFAULT 'active'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    deleted_at timestamp(0) without time zone,
    email character varying(255),
    first_name character varying(255),
    last_name character varying(255),
    phone character varying(255),
    has_account boolean DEFAULT false NOT NULL,
    photo_path character varying(255),
    contract_type character varying(20) DEFAULT 'permanent'::character varying NOT NULL,
    start_date date,
    end_date date,
    CONSTRAINT employees_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'inactive'::character varying, 'pending'::character varying, 'ended'::character varying, 'left'::character varying, 'suspended'::character varying])::text[])))
);


ALTER TABLE public.employees OWNER TO postgres;

--
-- Name: employees_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.employees_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.employees_id_seq OWNER TO postgres;

--
-- Name: employees_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.employees_id_seq OWNED BY public.employees.id;


--
-- Name: experiences; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.experiences (
    id bigint NOT NULL,
    professional_profile_id bigint NOT NULL,
    title character varying(150) NOT NULL,
    company character varying(150) NOT NULL,
    location character varying(120),
    start_date date NOT NULL,
    end_date date,
    is_current boolean DEFAULT false NOT NULL,
    description text,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.experiences OWNER TO postgres;

--
-- Name: experiences_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.experiences_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.experiences_id_seq OWNER TO postgres;

--
-- Name: experiences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.experiences_id_seq OWNED BY public.experiences.id;


--
-- Name: failed_jobs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.failed_jobs (
    id bigint NOT NULL,
    uuid character varying(255) NOT NULL,
    connection character varying(255) NOT NULL,
    queue character varying(255) NOT NULL,
    payload text NOT NULL,
    exception text NOT NULL,
    failed_at timestamp(0) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.failed_jobs OWNER TO postgres;

--
-- Name: failed_jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.failed_jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.failed_jobs_id_seq OWNER TO postgres;

--
-- Name: failed_jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.failed_jobs_id_seq OWNED BY public.failed_jobs.id;


--
-- Name: job_batches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.job_batches (
    id character varying(255) NOT NULL,
    name character varying(255) NOT NULL,
    total_jobs integer NOT NULL,
    pending_jobs integer NOT NULL,
    failed_jobs integer NOT NULL,
    failed_job_ids text NOT NULL,
    options text,
    cancelled_at integer,
    created_at integer NOT NULL,
    finished_at integer
);


ALTER TABLE public.job_batches OWNER TO postgres;

--
-- Name: job_offer_skill; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.job_offer_skill (
    id bigint NOT NULL,
    job_offer_id bigint NOT NULL,
    skill_id bigint NOT NULL,
    min_level character varying(255) DEFAULT 'beginner'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT job_offer_skill_min_level_check CHECK (((min_level)::text = ANY ((ARRAY['beginner'::character varying, 'intermediate'::character varying, 'advanced'::character varying, 'expert'::character varying])::text[])))
);


ALTER TABLE public.job_offer_skill OWNER TO postgres;

--
-- Name: job_offer_skill_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.job_offer_skill_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.job_offer_skill_id_seq OWNER TO postgres;

--
-- Name: job_offer_skill_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.job_offer_skill_id_seq OWNED BY public.job_offer_skill.id;


--
-- Name: job_offers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.job_offers (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    created_by bigint NOT NULL,
    title character varying(180) NOT NULL,
    description text NOT NULL,
    offer_type character varying(255) NOT NULL,
    duration_text character varying(100),
    remote boolean DEFAULT false NOT NULL,
    country character varying(100),
    city character varying(100),
    salary_min integer,
    salary_max integer,
    currency character varying(3) DEFAULT 'MGA'::character varying NOT NULL,
    criteria text,
    application_deadline date,
    status character varying(255) DEFAULT 'draft'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    duration_months smallint,
    trial_enabled boolean DEFAULT true NOT NULL,
    CONSTRAINT job_offers_offer_type_check CHECK (((offer_type)::text = ANY ((ARRAY['internship'::character varying, 'apprenticeship'::character varying, 'student_project'::character varying, 'junior_mission'::character varying, 'freelance'::character varying, 'fixed_term'::character varying, 'permanent'::character varying, 'first_job'::character varying])::text[]))),
    CONSTRAINT job_offers_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'published'::character varying, 'closed'::character varying, 'expired'::character varying])::text[])))
);


ALTER TABLE public.job_offers OWNER TO postgres;

--
-- Name: job_offers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.job_offers_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.job_offers_id_seq OWNER TO postgres;

--
-- Name: job_offers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.job_offers_id_seq OWNED BY public.job_offers.id;


--
-- Name: jobs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.jobs (
    id bigint NOT NULL,
    queue character varying(255) NOT NULL,
    payload text NOT NULL,
    attempts smallint NOT NULL,
    reserved_at integer,
    available_at integer NOT NULL,
    created_at integer NOT NULL
);


ALTER TABLE public.jobs OWNER TO postgres;

--
-- Name: jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.jobs_id_seq OWNER TO postgres;

--
-- Name: jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.jobs_id_seq OWNED BY public.jobs.id;


--
-- Name: languages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.languages (
    id bigint NOT NULL,
    professional_profile_id bigint NOT NULL,
    name character varying(80) NOT NULL,
    level character varying(255) DEFAULT 'conversational'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT languages_level_check CHECK (((level)::text = ANY ((ARRAY['basic'::character varying, 'conversational'::character varying, 'fluent'::character varying, 'native'::character varying])::text[])))
);


ALTER TABLE public.languages OWNER TO postgres;

--
-- Name: languages_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.languages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.languages_id_seq OWNER TO postgres;

--
-- Name: languages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.languages_id_seq OWNED BY public.languages.id;


--
-- Name: match_interactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.match_interactions (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    target_type character varying(255) NOT NULL,
    target_id bigint NOT NULL,
    action character varying(30) NOT NULL,
    match_score_at_action integer,
    search_criteria json,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.match_interactions OWNER TO postgres;

--
-- Name: match_interactions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.match_interactions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.match_interactions_id_seq OWNER TO postgres;

--
-- Name: match_interactions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.match_interactions_id_seq OWNED BY public.match_interactions.id;


--
-- Name: match_weights; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.match_weights (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    weight_skills integer DEFAULT 40 NOT NULL,
    weight_location integer DEFAULT 15 NOT NULL,
    weight_availability integer DEFAULT 15 NOT NULL,
    weight_profile_type integer DEFAULT 10 NOT NULL,
    weight_verified integer DEFAULT 5 NOT NULL,
    weight_rating integer DEFAULT 10 NOT NULL,
    weight_rate integer DEFAULT 5 NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.match_weights OWNER TO postgres;

--
-- Name: match_weights_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.match_weights_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.match_weights_id_seq OWNER TO postgres;

--
-- Name: match_weights_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.match_weights_id_seq OWNED BY public.match_weights.id;


--
-- Name: messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.messages (
    id bigint NOT NULL,
    conversation_id bigint NOT NULL,
    sender_id bigint NOT NULL,
    body text NOT NULL,
    attachment_path character varying(255),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    attachment_name character varying(255),
    attachment_type character varying(255)
);


ALTER TABLE public.messages OWNER TO postgres;

--
-- Name: messages_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.messages_id_seq OWNER TO postgres;

--
-- Name: messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.messages_id_seq OWNED BY public.messages.id;


--
-- Name: migrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.migrations (
    id integer NOT NULL,
    migration character varying(255) NOT NULL,
    batch integer NOT NULL
);


ALTER TABLE public.migrations OWNER TO postgres;

--
-- Name: migrations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.migrations_id_seq OWNER TO postgres;

--
-- Name: migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.migrations_id_seq OWNED BY public.migrations.id;


--
-- Name: missions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.missions (
    id bigint NOT NULL,
    proposal_id bigint,
    requesting_company_id bigint,
    supplying_company_id bigint,
    professional_profile_id bigint NOT NULL,
    start_at date NOT NULL,
    end_at date,
    workload_percent smallint DEFAULT '100'::smallint NOT NULL,
    remote boolean DEFAULT false NOT NULL,
    status character varying(255) DEFAULT 'pending_employee'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    resource_offer_id bigint,
    is_trial boolean DEFAULT false NOT NULL,
    trial_ends_at date,
    title character varying(255),
    job_offer_id bigint,
    contract_type character varying(20),
    started_at timestamp(0) without time zone,
    CONSTRAINT missions_status_check CHECK (((status)::text = ANY ((ARRAY['pending_employee'::character varying, 'planned'::character varying, 'active'::character varying, 'completed'::character varying, 'cancelled'::character varying, 'trial'::character varying])::text[])))
);


ALTER TABLE public.missions OWNER TO postgres;

--
-- Name: missions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.missions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.missions_id_seq OWNER TO postgres;

--
-- Name: missions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.missions_id_seq OWNED BY public.missions.id;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    type character varying(60) NOT NULL,
    title character varying(180) NOT NULL,
    body text,
    subject_type character varying(255),
    subject_id bigint,
    read_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    data json
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.notifications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notifications_id_seq OWNER TO postgres;

--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: offer_comments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.offer_comments (
    id bigint NOT NULL,
    job_offer_id bigint NOT NULL,
    user_id bigint NOT NULL,
    content text NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.offer_comments OWNER TO postgres;

--
-- Name: offer_comments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.offer_comments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.offer_comments_id_seq OWNER TO postgres;

--
-- Name: offer_comments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.offer_comments_id_seq OWNED BY public.offer_comments.id;


--
-- Name: offer_likes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.offer_likes (
    id bigint NOT NULL,
    job_offer_id bigint NOT NULL,
    user_id bigint NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.offer_likes OWNER TO postgres;

--
-- Name: offer_likes_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.offer_likes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.offer_likes_id_seq OWNER TO postgres;

--
-- Name: offer_likes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.offer_likes_id_seq OWNED BY public.offer_likes.id;


--
-- Name: password_reset_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.password_reset_tokens (
    email character varying(255) NOT NULL,
    token character varying(255) NOT NULL,
    created_at timestamp(0) without time zone
);


ALTER TABLE public.password_reset_tokens OWNER TO postgres;

--
-- Name: personal_access_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.personal_access_tokens (
    id bigint NOT NULL,
    tokenable_type character varying(255) NOT NULL,
    tokenable_id bigint NOT NULL,
    name text NOT NULL,
    token character varying(64) NOT NULL,
    abilities text,
    last_used_at timestamp(0) without time zone,
    expires_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.personal_access_tokens OWNER TO postgres;

--
-- Name: personal_access_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.personal_access_tokens_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.personal_access_tokens_id_seq OWNER TO postgres;

--
-- Name: personal_access_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.personal_access_tokens_id_seq OWNED BY public.personal_access_tokens.id;


--
-- Name: portfolio_projects; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.portfolio_projects (
    id bigint NOT NULL,
    portfolio_id bigint NOT NULL,
    title character varying(180) NOT NULL,
    description text,
    project_url character varying(255),
    cover_image_path character varying(255),
    "position" smallint DEFAULT '0'::smallint NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    start_date date,
    end_date date,
    technologies json,
    project_type character varying(255) DEFAULT 'professional'::character varying NOT NULL
);


ALTER TABLE public.portfolio_projects OWNER TO postgres;

--
-- Name: portfolio_projects_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.portfolio_projects_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.portfolio_projects_id_seq OWNER TO postgres;

--
-- Name: portfolio_projects_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.portfolio_projects_id_seq OWNED BY public.portfolio_projects.id;


--
-- Name: portfolios; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.portfolios (
    id bigint NOT NULL,
    professional_profile_id bigint NOT NULL,
    public_slug character varying(220) NOT NULL,
    title character varying(180) NOT NULL,
    summary text,
    visibility character varying(255) DEFAULT 'public'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    theme character varying(255) DEFAULT 'minimal'::character varying NOT NULL,
    accent_color character varying(7) DEFAULT '#6EE7C8'::character varying NOT NULL,
    CONSTRAINT portfolios_theme_check CHECK (((theme)::text = ANY ((ARRAY['minimal'::character varying, 'bold'::character varying, 'corporate'::character varying, 'vibrant'::character varying])::text[]))),
    CONSTRAINT portfolios_visibility_check CHECK (((visibility)::text = ANY ((ARRAY['public'::character varying, 'private'::character varying])::text[])))
);


ALTER TABLE public.portfolios OWNER TO postgres;

--
-- Name: portfolios_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.portfolios_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.portfolios_id_seq OWNER TO postgres;

--
-- Name: portfolios_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.portfolios_id_seq OWNED BY public.portfolios.id;


--
-- Name: professional_profiles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.professional_profiles (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    profile_type character varying(255) NOT NULL,
    headline character varying(180) NOT NULL,
    bio text,
    visibility character varying(255) DEFAULT 'network'::character varying NOT NULL,
    country character varying(100),
    city character varying(100),
    portfolio_url character varying(255),
    cv_path character varying(255),
    is_verified boolean DEFAULT false NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    avatar_path character varying(255),
    linkedin_url character varying(255),
    github_url character varying(255),
    behance_url character varying(255),
    university character varying(255),
    field_of_study character varying(255),
    study_level character varying(255),
    is_young_talent boolean DEFAULT false NOT NULL,
    looking_for_opportunity boolean DEFAULT false NOT NULL,
    cover_path character varying(255),
    CONSTRAINT professional_profiles_profile_type_check CHECK (((profile_type)::text = ANY ((ARRAY['employee'::character varying, 'student'::character varying])::text[]))),
    CONSTRAINT professional_profiles_visibility_check CHECK (((visibility)::text = ANY ((ARRAY['public'::character varying, 'network'::character varying, 'private'::character varying])::text[])))
);


ALTER TABLE public.professional_profiles OWNER TO postgres;

--
-- Name: professional_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.professional_profiles_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.professional_profiles_id_seq OWNER TO postgres;

--
-- Name: professional_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.professional_profiles_id_seq OWNED BY public.professional_profiles.id;


--
-- Name: profile_skills; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.profile_skills (
    id bigint NOT NULL,
    professional_profile_id bigint NOT NULL,
    skill_id bigint NOT NULL,
    level character varying(255) DEFAULT 'intermediate'::character varying NOT NULL,
    years_experience smallint,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    notes text,
    is_featured boolean DEFAULT false NOT NULL,
    CONSTRAINT profile_skills_level_check CHECK (((level)::text = ANY ((ARRAY['beginner'::character varying, 'intermediate'::character varying, 'advanced'::character varying, 'expert'::character varying])::text[])))
);


ALTER TABLE public.profile_skills OWNER TO postgres;

--
-- Name: profile_skills_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.profile_skills_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.profile_skills_id_seq OWNER TO postgres;

--
-- Name: profile_skills_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.profile_skills_id_seq OWNED BY public.profile_skills.id;


--
-- Name: proposals; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.proposals (
    id bigint NOT NULL,
    resource_request_id bigint,
    professional_profile_id bigint NOT NULL,
    proposed_by_company_id bigint,
    message text,
    match_score smallint,
    status character varying(255) DEFAULT 'draft'::character varying NOT NULL,
    sent_at timestamp(0) without time zone,
    viewed_at timestamp(0) without time zone,
    responded_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    resource_offer_id bigint,
    to_company_id bigint,
    description text,
    conditions text,
    start_at date,
    end_at date,
    workload_percent smallint,
    remote boolean DEFAULT false NOT NULL,
    expires_at date,
    cancelled_at timestamp(0) without time zone,
    job_offer_id bigint,
    contract_kind character varying(20),
    interview_status character varying(20),
    interview_at timestamp(0) without time zone,
    interview_location character varying(255),
    interview_notes text,
    interview_validated_at timestamp(0) without time zone,
    interview_mode character varying(20),
    interview_link character varying(255),
    CONSTRAINT proposals_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'sent'::character varying, 'viewed'::character varying, 'accepted'::character varying, 'declined'::character varying, 'expired'::character varying])::text[])))
);


ALTER TABLE public.proposals OWNER TO postgres;

--
-- Name: proposals_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.proposals_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.proposals_id_seq OWNER TO postgres;

--
-- Name: proposals_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.proposals_id_seq OWNED BY public.proposals.id;


--
-- Name: ratings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ratings (
    id bigint NOT NULL,
    mission_id bigint NOT NULL,
    rated_by bigint NOT NULL,
    rater_role character varying(255) NOT NULL,
    skills_score smallint NOT NULL,
    quality_score smallint NOT NULL,
    communication_score smallint NOT NULL,
    punctuality_score smallint NOT NULL,
    collaboration_score smallint NOT NULL,
    comment text,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ratings_rater_role_check CHECK (((rater_role)::text = ANY ((ARRAY['company'::character varying, 'talent'::character varying])::text[])))
);


ALTER TABLE public.ratings OWNER TO postgres;

--
-- Name: ratings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ratings_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ratings_id_seq OWNER TO postgres;

--
-- Name: ratings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ratings_id_seq OWNED BY public.ratings.id;


--
-- Name: resource_offer_skill; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.resource_offer_skill (
    resource_offer_id bigint NOT NULL,
    skill_id bigint NOT NULL,
    level character varying(255),
    CONSTRAINT resource_offer_skill_level_check CHECK (((level)::text = ANY ((ARRAY['beginner'::character varying, 'intermediate'::character varying, 'advanced'::character varying, 'expert'::character varying])::text[])))
);


ALTER TABLE public.resource_offer_skill OWNER TO postgres;

--
-- Name: resource_offer_waitlists; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.resource_offer_waitlists (
    id bigint NOT NULL,
    resource_offer_id bigint NOT NULL,
    company_id bigint NOT NULL,
    user_id bigint NOT NULL,
    status character varying(20) DEFAULT 'waiting'::character varying NOT NULL,
    message text,
    desired_start_at date,
    notified_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.resource_offer_waitlists OWNER TO postgres;

--
-- Name: resource_offer_waitlists_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.resource_offer_waitlists_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.resource_offer_waitlists_id_seq OWNER TO postgres;

--
-- Name: resource_offer_waitlists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.resource_offer_waitlists_id_seq OWNED BY public.resource_offer_waitlists.id;


--
-- Name: resource_offers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.resource_offers (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    professional_profile_id bigint NOT NULL,
    title character varying(180) NOT NULL,
    description text,
    mission_type character varying(255) DEFAULT 'mission'::character varying NOT NULL,
    start_at date NOT NULL,
    end_at date NOT NULL,
    workload_percent smallint DEFAULT '100'::smallint NOT NULL,
    remote boolean DEFAULT false NOT NULL,
    country character varying(100),
    city character varying(100),
    visibility character varying(255) DEFAULT 'public'::character varying NOT NULL,
    status character varying(255) DEFAULT 'draft'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    conditions text,
    daily_rate integer,
    hourly_rate integer,
    workload_unit character varying(255) DEFAULT 'percentage'::character varying NOT NULL,
    workload_value integer DEFAULT 100 NOT NULL,
    location_type character varying(255) DEFAULT 'onsite'::character varying NOT NULL,
    location_city character varying(100),
    deleted_at timestamp(0) without time zone,
    published_at timestamp(0) without time zone,
    views_count integer DEFAULT 0 NOT NULL,
    CONSTRAINT resource_offers_location_type_check CHECK (((location_type)::text = ANY ((ARRAY['onsite'::character varying, 'remote'::character varying, 'hybrid'::character varying])::text[]))),
    CONSTRAINT resource_offers_mission_type_check CHECK (((mission_type)::text = ANY ((ARRAY['mission'::character varying, 'staffing'::character varying, 'freelance'::character varying, 'other'::character varying])::text[]))),
    CONSTRAINT resource_offers_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'published'::character varying, 'closed'::character varying])::text[]))),
    CONSTRAINT resource_offers_visibility_check CHECK (((visibility)::text = ANY ((ARRAY['public'::character varying, 'network'::character varying, 'private'::character varying])::text[]))),
    CONSTRAINT resource_offers_workload_unit_check CHECK (((workload_unit)::text = ANY ((ARRAY['percentage'::character varying, 'hours_per_week'::character varying, 'days_per_week'::character varying])::text[])))
);


ALTER TABLE public.resource_offers OWNER TO postgres;

--
-- Name: resource_offers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.resource_offers_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.resource_offers_id_seq OWNER TO postgres;

--
-- Name: resource_offers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.resource_offers_id_seq OWNED BY public.resource_offers.id;


--
-- Name: resource_request_comments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.resource_request_comments (
    id bigint NOT NULL,
    resource_request_id bigint NOT NULL,
    user_id bigint NOT NULL,
    content text NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.resource_request_comments OWNER TO postgres;

--
-- Name: resource_request_comments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.resource_request_comments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.resource_request_comments_id_seq OWNER TO postgres;

--
-- Name: resource_request_comments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.resource_request_comments_id_seq OWNED BY public.resource_request_comments.id;


--
-- Name: resource_request_likes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.resource_request_likes (
    id bigint NOT NULL,
    resource_request_id bigint NOT NULL,
    user_id bigint NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.resource_request_likes OWNER TO postgres;

--
-- Name: resource_request_likes_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.resource_request_likes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.resource_request_likes_id_seq OWNER TO postgres;

--
-- Name: resource_request_likes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.resource_request_likes_id_seq OWNED BY public.resource_request_likes.id;


--
-- Name: resource_request_skill; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.resource_request_skill (
    id bigint NOT NULL,
    resource_request_id bigint NOT NULL,
    skill_id bigint NOT NULL,
    min_level character varying(255) DEFAULT 'intermediate'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT resource_request_skill_min_level_check CHECK (((min_level)::text = ANY ((ARRAY['beginner'::character varying, 'intermediate'::character varying, 'advanced'::character varying, 'expert'::character varying])::text[])))
);


ALTER TABLE public.resource_request_skill OWNER TO postgres;

--
-- Name: resource_request_skill_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.resource_request_skill_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.resource_request_skill_id_seq OWNER TO postgres;

--
-- Name: resource_request_skill_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.resource_request_skill_id_seq OWNED BY public.resource_request_skill.id;


--
-- Name: resource_request_views; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.resource_request_views (
    id bigint NOT NULL,
    resource_request_id bigint NOT NULL,
    user_id bigint NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.resource_request_views OWNER TO postgres;

--
-- Name: resource_request_views_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.resource_request_views_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.resource_request_views_id_seq OWNER TO postgres;

--
-- Name: resource_request_views_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.resource_request_views_id_seq OWNED BY public.resource_request_views.id;


--
-- Name: resource_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.resource_requests (
    id bigint NOT NULL,
    company_id bigint,
    created_by bigint NOT NULL,
    title character varying(180) NOT NULL,
    description text NOT NULL,
    start_at date NOT NULL,
    end_at date,
    workload_percent smallint DEFAULT '100'::smallint NOT NULL,
    remote boolean DEFAULT false NOT NULL,
    country character varying(100),
    city character varying(100),
    status character varying(255) DEFAULT 'draft'::character varying NOT NULL,
    expires_at date,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    budget_min integer,
    budget_max integer,
    positions_count smallint DEFAULT '1'::smallint NOT NULL,
    urgency character varying(20) DEFAULT 'normal'::character varying NOT NULL,
    tags json,
    views_count integer DEFAULT 0 NOT NULL,
    proposals_count integer DEFAULT 0 NOT NULL,
    closed_reason character varying(20),
    closed_at timestamp(0) without time zone,
    author_type character varying(255) DEFAULT 'company'::character varying NOT NULL,
    shares_count integer DEFAULT 0 NOT NULL,
    contract_type character varying(255),
    mission_type character varying(30),
    CONSTRAINT resource_requests_author_type_check CHECK (((author_type)::text = ANY ((ARRAY['company'::character varying, 'talent'::character varying])::text[]))),
    CONSTRAINT resource_requests_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'published'::character varying, 'paused'::character varying, 'closed'::character varying, 'filled'::character varying, 'expired'::character varying])::text[])))
);


ALTER TABLE public.resource_requests OWNER TO postgres;

--
-- Name: resource_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.resource_requests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.resource_requests_id_seq OWNER TO postgres;

--
-- Name: resource_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.resource_requests_id_seq OWNED BY public.resource_requests.id;


--
-- Name: saved_searches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.saved_searches (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    company_id bigint,
    name character varying(180) NOT NULL,
    criteria json NOT NULL,
    notify_on_match boolean DEFAULT true NOT NULL,
    last_run_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.saved_searches OWNER TO postgres;

--
-- Name: saved_searches_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.saved_searches_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.saved_searches_id_seq OWNER TO postgres;

--
-- Name: saved_searches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.saved_searches_id_seq OWNED BY public.saved_searches.id;


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sessions (
    id character varying(255) NOT NULL,
    user_id bigint,
    ip_address character varying(45),
    user_agent text,
    payload text NOT NULL,
    last_activity integer NOT NULL
);


ALTER TABLE public.sessions OWNER TO postgres;

--
-- Name: skill_aliases; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.skill_aliases (
    id bigint NOT NULL,
    skill_id bigint NOT NULL,
    alias character varying(255) NOT NULL,
    alias_slug character varying(255) NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.skill_aliases OWNER TO postgres;

--
-- Name: skill_aliases_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.skill_aliases_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.skill_aliases_id_seq OWNER TO postgres;

--
-- Name: skill_aliases_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.skill_aliases_id_seq OWNED BY public.skill_aliases.id;


--
-- Name: skill_categories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.skill_categories (
    id bigint NOT NULL,
    name character varying(100) NOT NULL,
    slug character varying(120) NOT NULL,
    parent_id bigint,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    icon character varying(60),
    "position" integer DEFAULT 0 NOT NULL,
    description text
);


ALTER TABLE public.skill_categories OWNER TO postgres;

--
-- Name: skill_categories_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.skill_categories_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.skill_categories_id_seq OWNER TO postgres;

--
-- Name: skill_categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.skill_categories_id_seq OWNED BY public.skill_categories.id;


--
-- Name: skills; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.skills (
    id bigint NOT NULL,
    skill_category_id bigint,
    name character varying(120) NOT NULL,
    slug character varying(140) NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    description text,
    "position" integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.skills OWNER TO postgres;

--
-- Name: skills_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.skills_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.skills_id_seq OWNER TO postgres;

--
-- Name: skills_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.skills_id_seq OWNED BY public.skills.id;


--
-- Name: universities; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.universities (
    id bigint NOT NULL,
    owner_user_id bigint NOT NULL,
    name character varying(180) NOT NULL,
    slug character varying(220) NOT NULL,
    description text,
    country character varying(100),
    city character varying(100),
    address character varying(255),
    latitude numeric(10,7),
    longitude numeric(10,7),
    website character varying(255),
    logo_path character varying(255),
    is_verified boolean DEFAULT false NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    user_id bigint,
    type character varying(30),
    region character varying(120),
    phone character varying(40),
    contact_email character varying(255),
    founded_year smallint,
    accreditation character varying(255),
    size character varying(255),
    sector character varying(255),
    campus character varying(255)
);


ALTER TABLE public.universities OWNER TO postgres;

--
-- Name: universities_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.universities_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.universities_id_seq OWNER TO postgres;

--
-- Name: universities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.universities_id_seq OWNED BY public.universities.id;


--
-- Name: university_conventions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_conventions (
    id bigint NOT NULL,
    university_id bigint NOT NULL,
    student_id bigint NOT NULL,
    company_id bigint,
    job_offer_id bigint,
    mission_id bigint,
    title character varying(255) NOT NULL,
    type character varying(30) DEFAULT 'internship'::character varying NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    start_date date,
    end_date date,
    academic_tutor character varying(255),
    company_tutor character varying(255),
    document_path character varying(255),
    notes text,
    created_by bigint,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_conventions OWNER TO postgres;

--
-- Name: university_conventions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_conventions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_conventions_id_seq OWNER TO postgres;

--
-- Name: university_conventions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_conventions_id_seq OWNED BY public.university_conventions.id;


--
-- Name: university_departments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_departments (
    id bigint NOT NULL,
    university_id bigint NOT NULL,
    name character varying(255) NOT NULL,
    code character varying(30),
    head_name character varying(255),
    description text,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_departments OWNER TO postgres;

--
-- Name: university_departments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_departments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_departments_id_seq OWNER TO postgres;

--
-- Name: university_departments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_departments_id_seq OWNED BY public.university_departments.id;


--
-- Name: university_members; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_members (
    id bigint NOT NULL,
    university_id bigint NOT NULL,
    user_id bigint,
    name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    role character varying(30) DEFAULT 'internship_office'::character varying NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_members OWNER TO postgres;

--
-- Name: university_members_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_members_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_members_id_seq OWNER TO postgres;

--
-- Name: university_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_members_id_seq OWNED BY public.university_members.id;


--
-- Name: university_opportunities; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_opportunities (
    id bigint NOT NULL,
    university_id bigint NOT NULL,
    company_id bigint,
    job_offer_id bigint,
    program_id bigint,
    title character varying(255) NOT NULL,
    type character varying(30) DEFAULT 'stage'::character varying NOT NULL,
    description text,
    deadline date,
    status character varying(20) DEFAULT 'published'::character varying NOT NULL,
    created_by bigint,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_opportunities OWNER TO postgres;

--
-- Name: university_opportunities_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_opportunities_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_opportunities_id_seq OWNER TO postgres;

--
-- Name: university_opportunities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_opportunities_id_seq OWNED BY public.university_opportunities.id;


--
-- Name: university_partnerships; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_partnerships (
    id bigint NOT NULL,
    university_id bigint NOT NULL,
    company_id bigint NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    initiated_by character varying(20) DEFAULT 'university'::character varying NOT NULL,
    message text,
    notes text,
    started_at timestamp(0) without time zone,
    ended_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_partnerships OWNER TO postgres;

--
-- Name: university_partnerships_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_partnerships_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_partnerships_id_seq OWNER TO postgres;

--
-- Name: university_partnerships_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_partnerships_id_seq OWNED BY public.university_partnerships.id;


--
-- Name: university_programs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_programs (
    id bigint NOT NULL,
    university_id bigint NOT NULL,
    department_id bigint,
    name character varying(255) NOT NULL,
    level character varying(30),
    duration_years smallint,
    description text,
    skills json,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_programs OWNER TO postgres;

--
-- Name: university_programs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_programs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_programs_id_seq OWNER TO postgres;

--
-- Name: university_programs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_programs_id_seq OWNED BY public.university_programs.id;


--
-- Name: university_resource_interests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_resource_interests (
    id bigint NOT NULL,
    offer_id bigint NOT NULL,
    company_id bigint NOT NULL,
    message text,
    start_date date,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    responded_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_resource_interests OWNER TO postgres;

--
-- Name: university_resource_interests_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_resource_interests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_resource_interests_id_seq OWNER TO postgres;

--
-- Name: university_resource_interests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_resource_interests_id_seq OWNED BY public.university_resource_interests.id;


--
-- Name: university_resource_offer_students; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_resource_offer_students (
    id bigint NOT NULL,
    offer_id bigint NOT NULL,
    student_id bigint NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_resource_offer_students OWNER TO postgres;

--
-- Name: university_resource_offer_students_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_resource_offer_students_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_resource_offer_students_id_seq OWNER TO postgres;

--
-- Name: university_resource_offer_students_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_resource_offer_students_id_seq OWNED BY public.university_resource_offer_students.id;


--
-- Name: university_resource_offers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_resource_offers (
    id bigint NOT NULL,
    university_id bigint NOT NULL,
    title character varying(255) NOT NULL,
    type character varying(30) NOT NULL,
    description text,
    skills json,
    available_from date,
    duration_months smallint,
    deadline date,
    target_company_id bigint,
    resource_request_id bigint,
    status character varying(20) DEFAULT 'published'::character varying NOT NULL,
    created_by bigint,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_resource_offers OWNER TO postgres;

--
-- Name: university_resource_offers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_resource_offers_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_resource_offers_id_seq OWNER TO postgres;

--
-- Name: university_resource_offers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_resource_offers_id_seq OWNED BY public.university_resource_offers.id;


--
-- Name: university_students; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_students (
    id bigint NOT NULL,
    university_id bigint NOT NULL,
    user_id bigint,
    program_id bigint,
    student_number character varying(60),
    full_name character varying(255) NOT NULL,
    email character varying(255),
    level character varying(30),
    academic_year character varying(20),
    graduation_year smallint,
    verification_status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    verified_at timestamp(0) without time zone,
    verified_by bigint,
    verification_note text,
    origin character varying(20) DEFAULT 'university'::character varying NOT NULL,
    placement_status character varying(30) DEFAULT 'searching'::character varying NOT NULL,
    placement_company_id bigint,
    placement_company_name character varying(255),
    placement_title character varying(255),
    placement_start date,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


ALTER TABLE public.university_students OWNER TO postgres;

--
-- Name: university_students_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.university_students_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.university_students_id_seq OWNER TO postgres;

--
-- Name: university_students_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.university_students_id_seq OWNED BY public.university_students.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    email_verified_at timestamp(0) without time zone,
    password character varying(255) NOT NULL,
    remember_token character varying(100),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    role character varying(255) DEFAULT 'employee'::character varying NOT NULL,
    phone character varying(255),
    avatar_path character varying(255),
    status character varying(255) DEFAULT 'active'::character varying NOT NULL,
    deleted_at timestamp(0) without time zone,
    first_name character varying(100),
    last_name character varying(100),
    country character varying(100),
    theme_preference character varying(20) DEFAULT 'light'::character varying NOT NULL,
    font_size character varying(20) DEFAULT 'normal'::character varying NOT NULL,
    high_contrast boolean DEFAULT false NOT NULL,
    reduce_motion boolean DEFAULT false NOT NULL,
    provider character varying(50),
    provider_id character varying(255),
    last_login_at timestamp(0) without time zone,
    resource_requests_last_seen_at timestamp(0) without time zone,
    proposals_last_seen_at timestamp(0) without time zone,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['admin'::character varying, 'company'::character varying, 'employee'::character varying, 'student'::character varying, 'university'::character varying])::text[]))),
    CONSTRAINT users_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'inactive'::character varying, 'suspended'::character varying])::text[])))
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: verification_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.verification_requests (
    id bigint NOT NULL,
    verifiable_type character varying(255) NOT NULL,
    verifiable_id bigint NOT NULL,
    requested_by bigint NOT NULL,
    reviewed_by bigint,
    document_path character varying(255),
    status character varying(255) DEFAULT 'pending'::character varying NOT NULL,
    review_note text,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    deleted_at timestamp(0) without time zone,
    CONSTRAINT verification_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying])::text[])))
);


ALTER TABLE public.verification_requests OWNER TO postgres;

--
-- Name: verification_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.verification_requests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.verification_requests_id_seq OWNER TO postgres;

--
-- Name: verification_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.verification_requests_id_seq OWNED BY public.verification_requests.id;


--
-- Name: applications id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.applications ALTER COLUMN id SET DEFAULT nextval('public.applications_id_seq'::regclass);


--
-- Name: availability_windows id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.availability_windows ALTER COLUMN id SET DEFAULT nextval('public.availability_windows_id_seq'::regclass);


--
-- Name: certifications id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.certifications ALTER COLUMN id SET DEFAULT nextval('public.certifications_id_seq'::regclass);


--
-- Name: companies id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.companies ALTER COLUMN id SET DEFAULT nextval('public.companies_id_seq'::regclass);


--
-- Name: company_members id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.company_members ALTER COLUMN id SET DEFAULT nextval('public.company_members_id_seq'::regclass);


--
-- Name: conversation_participants id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversation_participants ALTER COLUMN id SET DEFAULT nextval('public.conversation_participants_id_seq'::regclass);


--
-- Name: conversations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversations ALTER COLUMN id SET DEFAULT nextval('public.conversations_id_seq'::regclass);


--
-- Name: document_history id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_history ALTER COLUMN id SET DEFAULT nextval('public.document_history_id_seq'::regclass);


--
-- Name: document_versions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_versions ALTER COLUMN id SET DEFAULT nextval('public.document_versions_id_seq'::regclass);


--
-- Name: documents id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents ALTER COLUMN id SET DEFAULT nextval('public.documents_id_seq'::regclass);


--
-- Name: educations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.educations ALTER COLUMN id SET DEFAULT nextval('public.educations_id_seq'::regclass);


--
-- Name: employees id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employees ALTER COLUMN id SET DEFAULT nextval('public.employees_id_seq'::regclass);


--
-- Name: experiences id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.experiences ALTER COLUMN id SET DEFAULT nextval('public.experiences_id_seq'::regclass);


--
-- Name: failed_jobs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.failed_jobs ALTER COLUMN id SET DEFAULT nextval('public.failed_jobs_id_seq'::regclass);


--
-- Name: job_offer_skill id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_offer_skill ALTER COLUMN id SET DEFAULT nextval('public.job_offer_skill_id_seq'::regclass);


--
-- Name: job_offers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_offers ALTER COLUMN id SET DEFAULT nextval('public.job_offers_id_seq'::regclass);


--
-- Name: jobs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.jobs ALTER COLUMN id SET DEFAULT nextval('public.jobs_id_seq'::regclass);


--
-- Name: languages id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.languages ALTER COLUMN id SET DEFAULT nextval('public.languages_id_seq'::regclass);


--
-- Name: match_interactions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.match_interactions ALTER COLUMN id SET DEFAULT nextval('public.match_interactions_id_seq'::regclass);


--
-- Name: match_weights id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.match_weights ALTER COLUMN id SET DEFAULT nextval('public.match_weights_id_seq'::regclass);


--
-- Name: messages id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages ALTER COLUMN id SET DEFAULT nextval('public.messages_id_seq'::regclass);


--
-- Name: migrations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.migrations ALTER COLUMN id SET DEFAULT nextval('public.migrations_id_seq'::regclass);


--
-- Name: missions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.missions ALTER COLUMN id SET DEFAULT nextval('public.missions_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: offer_comments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offer_comments ALTER COLUMN id SET DEFAULT nextval('public.offer_comments_id_seq'::regclass);


--
-- Name: offer_likes id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offer_likes ALTER COLUMN id SET DEFAULT nextval('public.offer_likes_id_seq'::regclass);


--
-- Name: personal_access_tokens id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_access_tokens ALTER COLUMN id SET DEFAULT nextval('public.personal_access_tokens_id_seq'::regclass);


--
-- Name: portfolio_projects id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portfolio_projects ALTER COLUMN id SET DEFAULT nextval('public.portfolio_projects_id_seq'::regclass);


--
-- Name: portfolios id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portfolios ALTER COLUMN id SET DEFAULT nextval('public.portfolios_id_seq'::regclass);


--
-- Name: professional_profiles id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.professional_profiles ALTER COLUMN id SET DEFAULT nextval('public.professional_profiles_id_seq'::regclass);


--
-- Name: profile_skills id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profile_skills ALTER COLUMN id SET DEFAULT nextval('public.profile_skills_id_seq'::regclass);


--
-- Name: proposals id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proposals ALTER COLUMN id SET DEFAULT nextval('public.proposals_id_seq'::regclass);


--
-- Name: ratings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ratings ALTER COLUMN id SET DEFAULT nextval('public.ratings_id_seq'::regclass);


--
-- Name: resource_offer_waitlists id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offer_waitlists ALTER COLUMN id SET DEFAULT nextval('public.resource_offer_waitlists_id_seq'::regclass);


--
-- Name: resource_offers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offers ALTER COLUMN id SET DEFAULT nextval('public.resource_offers_id_seq'::regclass);


--
-- Name: resource_request_comments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_comments ALTER COLUMN id SET DEFAULT nextval('public.resource_request_comments_id_seq'::regclass);


--
-- Name: resource_request_likes id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_likes ALTER COLUMN id SET DEFAULT nextval('public.resource_request_likes_id_seq'::regclass);


--
-- Name: resource_request_skill id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_skill ALTER COLUMN id SET DEFAULT nextval('public.resource_request_skill_id_seq'::regclass);


--
-- Name: resource_request_views id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_views ALTER COLUMN id SET DEFAULT nextval('public.resource_request_views_id_seq'::regclass);


--
-- Name: resource_requests id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_requests ALTER COLUMN id SET DEFAULT nextval('public.resource_requests_id_seq'::regclass);


--
-- Name: saved_searches id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.saved_searches ALTER COLUMN id SET DEFAULT nextval('public.saved_searches_id_seq'::regclass);


--
-- Name: skill_aliases id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skill_aliases ALTER COLUMN id SET DEFAULT nextval('public.skill_aliases_id_seq'::regclass);


--
-- Name: skill_categories id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skill_categories ALTER COLUMN id SET DEFAULT nextval('public.skill_categories_id_seq'::regclass);


--
-- Name: skills id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skills ALTER COLUMN id SET DEFAULT nextval('public.skills_id_seq'::regclass);


--
-- Name: universities id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.universities ALTER COLUMN id SET DEFAULT nextval('public.universities_id_seq'::regclass);


--
-- Name: university_conventions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_conventions ALTER COLUMN id SET DEFAULT nextval('public.university_conventions_id_seq'::regclass);


--
-- Name: university_departments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_departments ALTER COLUMN id SET DEFAULT nextval('public.university_departments_id_seq'::regclass);


--
-- Name: university_members id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_members ALTER COLUMN id SET DEFAULT nextval('public.university_members_id_seq'::regclass);


--
-- Name: university_opportunities id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_opportunities ALTER COLUMN id SET DEFAULT nextval('public.university_opportunities_id_seq'::regclass);


--
-- Name: university_partnerships id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_partnerships ALTER COLUMN id SET DEFAULT nextval('public.university_partnerships_id_seq'::regclass);


--
-- Name: university_programs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_programs ALTER COLUMN id SET DEFAULT nextval('public.university_programs_id_seq'::regclass);


--
-- Name: university_resource_interests id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_interests ALTER COLUMN id SET DEFAULT nextval('public.university_resource_interests_id_seq'::regclass);


--
-- Name: university_resource_offer_students id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_offer_students ALTER COLUMN id SET DEFAULT nextval('public.university_resource_offer_students_id_seq'::regclass);


--
-- Name: university_resource_offers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_offers ALTER COLUMN id SET DEFAULT nextval('public.university_resource_offers_id_seq'::regclass);


--
-- Name: university_students id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_students ALTER COLUMN id SET DEFAULT nextval('public.university_students_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: verification_requests id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_requests ALTER COLUMN id SET DEFAULT nextval('public.verification_requests_id_seq'::regclass);


--
-- Data for Name: applications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.applications (id, job_offer_id, professional_profile_id, portfolio_id, cover_letter, cv_path, status, created_at, updated_at, viewed_at, shortlisted_at, interview_at, decided_at, recruiter_notes, interview_link, interview_timezone, interview_reminder_sent) FROM stdin;
1	3	4	1	Objet : Candidature pour un stage de fin d’études — Ingénieur(e) Logiciel iOS / macOS (H/F)\n\nMadame, Monsieur,\n\nActuellement en dernière année de [Cycle d'ingénieur / Master en Informatique] à [Nom de votre école ou université], je souhaite effectuer mon stage de fin d’études d’une durée de 6 mois à compter de [Janvier / Septembre] au sein des équipes d’ingénierie logicielle d’Apple.\n\nPassionné par le développement mobile et l’architecture logicielle, j’admire depuis longtemps la manière dont Apple allie performance matérielle, sécurité et fluidité d’utilisation. Au cours de mon parcours académique et de mes expériences précédentes, j’ai développé de solides compétences en programmation orientée objet, en algorithmique ainsi que dans la conception d’applications sous Swift, Xcode et C/C++. J’ai notamment eu l’occasion de concevoir [mentionner brièvement un projet concret, ex. : une application iOS dédiée à l'optimisation de la batterie / un projet de traitement de données en temps réel], ce qui m’a permis de me confronter aux enjeux d’optimisation mémoire, de gestion de la concurrence et d’écriture de tests automatisés.\n\nRejoindre votre centre de R&D représente pour moi une opportunité unique de contribuer à des produits utilisés par des millions de personnes tout en apprenant auprès d’ingénieurs de premier plan. Rigoureux, curieux et doté d’un fort esprit analytique, j’apprécie particulièrement le travail collaboratif, les revues de code constructives et la recherche constante de solutions élégantes à des problèmes techniques complexes. Par ailleurs, mon niveau d’anglais courant me permettra d’échanger avec aisance avec vos équipes internationales.\n\nJe serais honoré de pouvoir vous présenter mon parcours, mes réalisations techniques et ma motivation lors d’un entretien.\n\nDans l’attente de votre retour, je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.	\N	accepted	2026-11-15 16:03:35	2026-11-15 16:32:07	2026-11-15 16:05:20	2026-11-15 16:05:21	2026-11-17 11:00:00	2026-11-15 16:32:07	Interéssant!!	http://192.168.1.2:5173/interview/TalentShare-Entretien-1?name=Lucas+Rakoto&email=lucas%40gmail.com&role=candidate	Indian/Antananarivo	f
2	2	5	2	Objet : Candidature pour une alternance — Assistant(e) Marketing Digital & Communication (H/F)\n\nMadame, Monsieur,\n\nActuellement étudiant(e) en [Master / École de commerce — spécialisation Marketing & Communication] à [Nom de votre école ou université], je recherche un contrat [d’apprentissage / de professionnalisation] d’une durée de [12 / 24] mois à compter de [Mois/Année] afin d’intégrer l’équipe Marketing & Communication d’Apple.\n\nDepuis toujours admiratif(ve) de la capacité d’Apple à transformer des innovations technologiques complexes en expériences simples, désirables et universelles, je souhaite mettre mon énergie et ma créativité au service du rayonnement de votre marque sur le marché français et européen.\n\nAu cours de ma formation et de mes précédentes expériences [en stage / projet associatif / projet académique], j’ai développé de solides compétences dans la gestion de campagnes digitales, la création de contenus éditoriaux et visuels ainsi que l’analyse des performances marketing. Habitué(e) à mener des benchmarks concurrentiels et à suivre les tendances du secteur tech, j’accorde une attention particulière à la cohérence des messages, à l’esthétique des supports et au respect des chartes éditoriales.\n\nRigoureux(se), curieux(se) et doté(e) d’un excellent relationnel, j’apprécie le travail en équipe pluridisciplinaire et je sais m’adapter rapidement à un environnement exigeant et international. Ma maîtrise courante de l’anglais ainsi que mes excellentes qualités rédactionnelles en français me permettront de collaborer efficacement aussi bien avec vos équipes locales qu’avec vos partenaires internationaux.\n\nIntégrer Apple en alternance représente pour moi une opportunité exceptionnelle d’apprendre aux côtés de professionnels passionnés tout en contribuant concrètement au succès de vos prochaines campagnes.\n\nJe reste à votre entière disposition pour vous présenter mon parcours et ma motivation lors d’un entretien.\n\nDans l’attente de votre retour, je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.	\N	accepted	2026-11-15 16:52:43	2026-11-15 16:54:06	2026-11-15 16:53:50	\N	\N	2026-11-15 16:54:06	Acceptable	\N	Indian/Antananarivo	f
3	1	6	3	Objet : Candidature au poste de Spécialiste (H/F) — CDI\n\nMadame, Monsieur,\n\nConvaincu que la technologie prend tout son sens lorsqu’elle simplifie le quotidien et libère la créativité de chacun, je souhaite vous proposer ma candidature pour le poste de Spécialiste en CDI au sein de l’Apple Store de [Ville].\n\nDoté d’une solide expérience dans [la vente au détail / le conseil client / un secteur dynamique], j’ai développé un véritable goût pour le contact humain et l’accompagnement personnalisé. Mon approche consiste avant tout à écouter activement chaque visiteur afin de comprendre ses habitudes, ses envies et ses besoins réels, pour ensuite lui recommander les solutions les plus adaptées — qu’il s’agisse de l’écosystème matériel, des accessoires ou des services comme AppleCare+.\n\nPassionné par l’univers Apple et à l’aise pour vulgariser des fonctionnalités techniques auprès de publics très variés, je mets un point d’honneur à offrir un accueil chaleureux, fluide et mémorable, même lors des périodes de forte affluence. Habitué au travail en équipe, j’apprécie collaborer avec l’ensemble des pôles d’un magasin (Experts, Créatifs, Genius) afin de garantir à chaque client un parcours sans couture et une satisfaction durable.\n\nDynamique, adaptable et motivé à l’idée de m’inscrire sur le long terme au sein de votre entreprise, je suis prêt à m’investir pleinement, y compris en soirée et le week-end, pour faire vivre l’expérience Apple au quotidien.\n\nJe serais ravi de pouvoir échanger avec vous lors d’un entretien afin de vous témoigner de vive voix mon enthousiasme et mon sens du service.\n\nDans l’attente de votre retour, je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.	\N	accepted	2026-11-15 17:18:59	2026-11-15 17:19:54	2026-11-15 17:19:44	\N	\N	2026-11-15 17:19:54	excellent!!	\N	Indian/Antananarivo	f
\.


--
-- Data for Name: availability_windows; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.availability_windows (id, professional_profile_id, start_at, end_at, status, workload_percent, remote, created_at, updated_at, workload_unit, workload_value, type, location_type, location_city, notes, is_recurring, recurrence_pattern, deleted_at) FROM stdin;
\.


--
-- Data for Name: cache; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.cache (key, value, expiration) FROM stdin;
talentshare-cache-748d8fb071be83587f9ba1027754a83167b697b3:timer	i:1795076131;	1795076131
talentshare-cache-748d8fb071be83587f9ba1027754a83167b697b3	i:1;	1795076131
\.


--
-- Data for Name: cache_locks; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.cache_locks (key, owner, expiration) FROM stdin;
\.


--
-- Data for Name: certifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.certifications (id, professional_profile_id, name, issuing_organization, issue_date, credential_url, created_at, updated_at) FROM stdin;
1	4	Certification Développeur Web & Mobile / Fondamentaux du Développement Logiciel	OpenClassrooms	2026-11-05	https://www.coursera.org/verify/	2026-11-15 14:48:29	2026-11-15 14:48:29
\.


--
-- Data for Name: companies; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.companies (id, owner_user_id, name, slug, description, industry, size, country, city, address, latitude, longitude, website, logo_path, is_verified, created_at, updated_at, deleted_at) FROM stdin;
1	1	Apple	apple	Apple est une entreprise technologique multinationale spécialisée dans la conception, le développement et la commercialisation d'appareils électroniques grand public, de logiciels informatiques et de services en ligne. Reconnue pour son innovation, son design épuré et son écosystème intégré (iPhone, Mac, iPad, Apple Watch, iOS), sa mission est de créer les meilleurs produits au monde tout en laissant la planète dans un meilleur état qu'elle ne l'a trouvée.	Tech	501-1000	Guadeloupe	Bujumbura	Madagascar	\N	\N	https://www.apple.com	company-logos/XUDPt9axoaiPZN7RvWmG6SUbIdcalUSlD2Xpr1xa.png	f	2026-11-15 14:21:53	2026-11-15 14:21:54	\N
2	2	TotalEnergies	totalenergies	TotalEnergies est une compagnie multi-énergies mondiale de production et de fourniture d’énergies : pétrole et biocarburants, gaz naturel et gaz verts, renouvelables et électricité. Présente dans plus de 120 pays, l'entreprise place le développement durable dans toutes ses dimensions au cœur de ses projets et de ses opérations pour contribuer au bien-être des populations et à la transition énergétique.	Industrie	1000+	Madagascar	Fianarantsoa	FIANARANTSOA	\N	\N	https://totalenergies.com	company-logos/mRywW6ISRzNktQPYu2zKXNoBWb29YUAFlc3tsmxL.png	f	2026-11-15 14:30:39	2026-11-15 14:30:39	\N
3	3	Air France-KLM	air-france-klm	Air France-KLM est un groupe aérien majeur né de la fusion entre Air France et KLM. Acteur mondial de premier plan dans le transport aérien de passagers, de fret et la maintenance aéronautique, le groupe opère un vaste réseau international reliant des centaines de destinations à travers le monde, guidé par des engagements forts en matière de service client et de transition écologique.	Transport	501-1000	Madagascar	Mahajanga	Mahajanga	\N	\N	https://www.airfranceklm.com	company-logos/LnZcTKkW0rfeAa1ozHpoHBjzFx9uUT3NDB35Df3g.png	f	2026-11-15 14:38:07	2026-11-15 14:38:07	\N
\.


--
-- Data for Name: company_members; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.company_members (id, company_id, user_id, role, status, created_at, updated_at, deleted_at) FROM stdin;
1	1	1	owner	active	2026-11-15 14:21:53	2026-11-15 14:21:53	\N
2	2	2	owner	active	2026-11-15 14:30:39	2026-11-15 14:30:39	\N
3	3	3	owner	active	2026-11-15 14:38:07	2026-11-15 14:38:07	\N
4	1	6	member	active	2026-11-15 17:31:19	2026-11-15 17:31:19	\N
5	1	8	member	active	2026-11-15 22:49:50	2026-11-15 22:49:50	\N
6	1	5	member	active	2026-11-15 23:06:34	2026-11-15 23:06:34	\N
7	1	9	member	active	2026-11-16 00:34:00	2026-11-16 00:34:00	\N
8	3	9	member	active	2026-11-16 16:04:31	2026-11-16 16:04:31	\N
\.


--
-- Data for Name: conversation_participants; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.conversation_participants (id, conversation_id, user_id, last_read_at, created_at, updated_at, is_archived) FROM stdin;
1	1	2	2026-11-15 16:45:00	2026-11-15 16:26:15	2026-11-15 16:45:00	f
2	1	4	2026-11-15 16:45:14	2026-11-15 16:26:15	2026-11-15 16:45:14	f
5	3	1	\N	2026-11-15 17:19:54	2026-11-15 17:19:54	f
6	3	6	2026-11-15 17:24:21	2026-11-15 17:19:54	2026-11-15 17:24:21	f
8	4	1	\N	2026-11-15 22:42:05	2026-11-15 22:42:05	f
7	4	8	2026-11-15 22:42:33	2026-11-15 22:42:05	2026-11-15 22:42:33	f
10	5	1	\N	2026-11-15 22:49:32	2026-11-15 22:49:32	f
3	2	1	2026-11-15 16:56:03	2026-11-15 16:54:06	2026-11-15 16:56:03	f
9	5	8	2026-11-15 22:51:32	2026-11-15 22:49:32	2026-11-15 22:51:32	f
4	2	5	2026-11-15 23:06:01	2026-11-15 16:54:06	2026-11-15 23:06:01	f
11	5	5	2026-11-15 23:07:18	2026-11-15 23:06:09	2026-11-15 23:07:18	f
\.


--
-- Data for Name: conversations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.conversations (id, subject_type, subject_id, title, created_at, updated_at) FROM stdin;
1	App\\Models\\Company	2	Collaboration – Stage — Ingénieur(e) Logiciel iOS / macOS (H/F)	2026-11-15 16:26:15	2026-11-15 16:44:46
2	App\\Models\\Company	1	Collaboration – Alternance — Assistant(e) Marketing Digital & Communication (H/F)	2026-11-15 16:54:06	2026-11-15 16:54:06
3	App\\Models\\Company	1	Collaboration – Spécialiste (H/F) — Apple Store	2026-11-15 17:19:54	2026-11-15 17:19:54
4	\N	\N	\N	2026-11-15 22:42:05	2026-11-15 22:42:05
5	\N	\N	Mission : Renfort Développeur Web Full-Stack (React / Laravel)	2026-11-15 22:49:32	2026-11-15 22:49:32
\.


--
-- Data for Name: document_history; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.document_history (id, document_id, user_id, action, old_value, new_value, notes, created_at, updated_at) FROM stdin;
1	1	2	created	\N	\N	Document uploadé : CV_Lova.pdf	2026-11-15 16:34:30	2026-11-15 16:34:30
2	2	2	created	\N	\N	Document uploadé : CV_Lova.pdf	2026-11-15 16:43:14	2026-11-15 16:43:14
3	3	1	created	\N	\N	Document uploadé : portfolio-portfolio.pdf	2026-11-15 16:54:28	2026-11-15 16:54:28
4	4	1	created	\N	\N	Document uploadé : portfolio-portfolio (4).pdf	2026-11-15 17:20:22	2026-11-15 17:20:22
5	5	1	created	\N	\N	Document uploadé : CV_Lova.pdf	2026-11-15 22:46:15	2026-11-15 22:46:15
6	6	1	created	\N	\N	Document uploadé : portfolio-portfolio (5).pdf	2026-11-15 23:04:56	2026-11-15 23:04:56
7	7	1	created	\N	\N	Document uploadé : CV_Lova.pdf	2026-11-15 23:05:04	2026-11-15 23:05:04
8	10	2	created	\N	\N	Document uploadé : CV_Lova.pdf	2026-11-16 16:04:52	2026-11-16 16:04:52
\.


--
-- Data for Name: document_versions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.document_versions (id, document_id, version_number, file_path, original_name, mime_type, size, notes, uploaded_by, created_at, updated_at) FROM stdin;
1	1	1	documents/2026/11/UH53xPpGI0SqamQSf4MJjrt1pSjuTJCH17C6Lx1z.pdf	CV_Lova.pdf	application/pdf	153243	\N	2	2026-11-15 16:34:30	2026-11-15 16:34:30
2	2	1	documents/2026/11/MUowfxlwiBKkXoSffRZ03mQa3HQzWLewR9UQ7Y1t.pdf	CV_Lova.pdf	application/pdf	153243	\N	2	2026-11-15 16:43:14	2026-11-15 16:43:14
3	3	1	documents/2026/11/SgMEq5XMVkJFdRvv9rME2iyGKnq2RBtrr5SZyvJ2.pdf	portfolio-portfolio.pdf	application/pdf	1870795	\N	1	2026-11-15 16:54:28	2026-11-15 16:54:28
4	4	1	documents/2026/11/VH737gRTYj1zA5C6kMrADLZ4C8MWSYiIQ8ToYksE.pdf	portfolio-portfolio (4).pdf	application/pdf	7563332	\N	1	2026-11-15 17:20:22	2026-11-15 17:20:22
5	5	1	documents/2026/11/ta4vHXEspE16wvhiocTCLgcDcEpxBXQosO4gzO7a.pdf	CV_Lova.pdf	application/pdf	153243	\N	1	2026-11-15 22:46:15	2026-11-15 22:46:15
6	6	1	documents/2026/11/aYFS4bYsvAlRVogKcXXiPpUWLUnV7Noe0lUnEYXD.pdf	portfolio-portfolio (5).pdf	application/pdf	133041	\N	1	2026-11-15 23:04:56	2026-11-15 23:04:56
7	7	1	documents/2026/11/wgyEaPqJmLtxzjKg22ygoP1myJUYZc45gVLb8pcc.pdf	CV_Lova.pdf	application/pdf	153243	\N	1	2026-11-15 23:05:04	2026-11-15 23:05:04
8	10	1	documents/2026/11/IoECh0e8ILRA3tnByowq1HXU1Kj4IQ23kOqh6zfp.pdf	CV_Lova.pdf	application/pdf	153243	\N	2	2026-11-16 16:04:52	2026-11-16 16:04:52
\.


--
-- Data for Name: documents; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.documents (id, documentable_type, documentable_id, uploaded_by, type, file_path, version, status, created_at, updated_at, original_name, mime_type, size, document_type, current_version, expires_at, signed_at, signed_by, notes, deleted_at) FROM stdin;
1	App\\Models\\Mission	2	2	contract	documents/2026/11/UH53xPpGI0SqamQSf4MJjrt1pSjuTJCH17C6Lx1z.pdf	1	draft	2026-11-15 16:34:29	2026-11-15 16:34:29	CV_Lova.pdf	application/pdf	153243	contract	1	\N	\N	\N	\N	\N
2	App\\Models\\Mission	1	2	contract	documents/2026/11/MUowfxlwiBKkXoSffRZ03mQa3HQzWLewR9UQ7Y1t.pdf	1	draft	2026-11-15 16:43:14	2026-11-15 16:43:14	CV_Lova.pdf	application/pdf	153243	contract	1	\N	\N	\N	\N	\N
3	App\\Models\\Mission	3	1	agreement	documents/2026/11/SgMEq5XMVkJFdRvv9rME2iyGKnq2RBtrr5SZyvJ2.pdf	1	draft	2026-11-15 16:54:28	2026-11-15 16:54:28	portfolio-portfolio.pdf	application/pdf	1870795	agreement	1	\N	\N	\N	\N	\N
4	App\\Models\\Mission	4	1	attachment	documents/2026/11/VH737gRTYj1zA5C6kMrADLZ4C8MWSYiIQ8ToYksE.pdf	1	draft	2026-11-15 17:20:22	2026-11-15 17:20:22	portfolio-portfolio (4).pdf	application/pdf	7563332	attachment	1	\N	\N	\N	\N	\N
5	App\\Models\\Mission	5	1	attachment	documents/2026/11/ta4vHXEspE16wvhiocTCLgcDcEpxBXQosO4gzO7a.pdf	1	draft	2026-11-15 22:46:14	2026-11-15 22:49:32	CV_Lova.pdf	application/pdf	153243	attachment	1	\N	\N	\N	\N	\N
6	App\\Models\\Mission	6	1	contract	documents/2026/11/aYFS4bYsvAlRVogKcXXiPpUWLUnV7Noe0lUnEYXD.pdf	1	draft	2026-11-15 23:04:56	2026-11-15 23:06:09	portfolio-portfolio (5).pdf	application/pdf	133041	contract	1	\N	\N	\N	\N	\N
7	App\\Models\\Mission	6	1	attachment	documents/2026/11/wgyEaPqJmLtxzjKg22ygoP1myJUYZc45gVLb8pcc.pdf	1	draft	2026-11-15 23:05:04	2026-11-15 23:06:09	CV_Lova.pdf	application/pdf	153243	attachment	1	\N	\N	\N	\N	\N
8	App\\Models\\Proposal	3	2	other	proposals/3/GAXNoOqg6llKaGCr2xroF3FzhOmcAIVf3bASGeXs.pdf	1	draft	2026-11-15 23:35:49	2026-11-15 23:35:49	CV_Lova.pdf	application/pdf	153243	attachment	1	\N	\N	\N	\N	\N
9	App\\Models\\Proposal	4	1	other	proposals/4/ZvQ7jdQpAYwSjvnMupLwGpS9dWydPqd9QZziJmT4.pdf	1	draft	2026-11-16 00:25:40	2026-11-16 00:25:40	CV_Lova.pdf	application/pdf	153243	attachment	1	\N	\N	\N	\N	\N
10	App\\Models\\Mission	8	2	invoice	documents/2026/11/IoECh0e8ILRA3tnByowq1HXU1Kj4IQ23kOqh6zfp.pdf	1	draft	2026-11-16 16:04:52	2026-11-16 16:04:52	CV_Lova.pdf	application/pdf	153243	invoice	1	\N	\N	\N	\N	\N
\.


--
-- Data for Name: educations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.educations (id, professional_profile_id, institution, degree, field_of_study, start_date, end_date, is_current, created_at, updated_at, study_level, is_young_talent) FROM stdin;
2	5	EMIT	Licence	Informatique	2026-03-05	\N	t	2026-11-15 15:00:38	2026-11-15 15:00:38	M2	f
3	4	Ecole Nationale de l'Informatique	License en cours	Informatique générale	2024-01-18	\N	t	2026-11-18 14:13:32	2026-11-18 14:13:32	L3	f
4	16	Ecole Nationale de l'Informatique	License en cours	Génie logiciel et base de données	2024-02-20	\N	t	2026-11-20 08:04:07	2026-11-20 08:04:07	L3	f
\.


--
-- Data for Name: employees; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.employees (id, company_id, user_id, "position", status, created_at, updated_at, deleted_at, email, first_name, last_name, phone, has_account, photo_path, contract_type, start_date, end_date) FROM stdin;
4	2	4	Stage — Ingénieur(e) Logiciel iOS / macOS (H/F)	active	2026-11-15 17:00:36	2026-11-15 17:03:59	\N	lucas@gmail.com	Lucas Rakoto		\N	t	\N	internship	2026-11-15	2027-02-15
7	1	6	Spécialiste (H/F) — Apple Store	active	2026-11-15 17:31:19	2026-11-15 17:31:19	\N	marc@gmail.com	Marc Andriamanantsoa		\N	t	\N	permanent	2026-11-15	\N
8	1	8	Renfort Développeur Web Full-Stack (React / Laravel)	active	2026-11-15 22:49:32	2026-11-15 22:49:50	\N	miariniainaanthony2713@gmail.com	Miariniaina Anthony Naivoson Rakotondrasoa		\N	t	\N	fixed_term	2026-11-15	2027-11-20
5	1	5	Renfort Développeur Web Full-Stack (React / Laravel)	active	2026-11-15 17:11:48	2026-11-15 23:06:34	\N	diary@gmail.com	Diary Rasoanaivo		\N	t	\N	fixed_term	2026-11-15	2027-11-20
9	2	\N	Responsable marketing and innovation	active	2026-11-15 23:55:02	2026-11-16 00:11:04	2026-11-16 00:11:04	anita34@gmail.com	Anita	RASOLOARISOA	0342156433	f	\N	permanent	2026-11-15	\N
10	2	\N	\N	active	2026-11-16 00:11:50	2026-11-16 00:18:25	2026-11-16 00:18:25	anitarasolo@gmail.com	Anita	RASOLOARISOA	\N	f	\N	permanent	2026-11-15	\N
11	2	9	Responsable Marketing	active	2026-11-16 00:20:23	2026-11-16 00:20:23	\N	harena24@gmail.com	RAKOTOARIMANANA	Harena Mariella	\N	t	employees/photos/x3rDXJDijLJmshNqp0HZ18InPcT5s267GGJLPklH.png	permanent	2026-11-15	\N
12	1	9	Responsable Marketing disponible pour 6 mois	active	2026-11-16 00:34:00	2026-11-16 00:34:00	\N	harena24@gmail.com	RAKOTOARIMANANA Harena Mariella		\N	t	\N	sharing	2026-11-16	2027-05-19
13	3	9	Responsable Marketing disponible pour 6 mois	active	2026-11-16 16:04:31	2026-11-16 16:04:31	\N	harena24@gmail.com	RAKOTOARIMANANA Harena Mariella		\N	t	\N	sharing	2026-11-16	2027-05-19
\.


--
-- Data for Name: experiences; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.experiences (id, professional_profile_id, title, company, location, start_date, end_date, is_current, description, created_at, updated_at) FROM stdin;
1	4	Stagiaire Développeur Web Full-Stack	Pulse Digital Madagascar	Antananarivo, Madagascar	2026-11-06	\N	t	Participation à la conception et au développement d'applications web internes et clients. Intégration d'interfaces réactives (React / Bootstrap), création d'API REST avec Laravel et gestion de bases de données MySQL. Collaboration avec l'équipe technique en méthode Agile (Trello, Git) et rédaction de la documentation fonctionnelle.	2026-11-15 14:43:17	2026-11-15 14:43:17
2	5	Stagiaire Développeuse Web Full-Stack	Orange Madagascar	Antananarivo	2026-11-02	\N	t	Participation à la conception et au développement d'applications web. Intégration d'interfaces réactives (React / Bootstrap), création d'API REST avec Laravel et gestion de bases de données MySQL en méthode Agile.	2026-11-15 14:59:26	2026-11-15 14:59:26
\.


--
-- Data for Name: failed_jobs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.failed_jobs (id, uuid, connection, queue, payload, exception, failed_at) FROM stdin;
\.


--
-- Data for Name: job_batches; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.job_batches (id, name, total_jobs, pending_jobs, failed_jobs, failed_job_ids, options, cancelled_at, created_at, finished_at) FROM stdin;
\.


--
-- Data for Name: job_offer_skill; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.job_offer_skill (id, job_offer_id, skill_id, min_level, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: job_offers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.job_offers (id, company_id, created_by, title, description, offer_type, duration_text, remote, country, city, salary_min, salary_max, currency, criteria, application_deadline, status, created_at, updated_at, duration_months, trial_enabled) FROM stdin;
4	3	3	echnicien(ne) Support Technique — Genius (H/F)	Résumé du poste\nEn tant que Genius en CDD, vous incarnez l'expertise technique d’Apple au cœur de l’Apple Store. Votre mission principale consiste à diagnostiquer, dépanner et réparer les produits matériels et logiciels des clients tout en leur offrant une assistance rassurante, claire et bienveillante au Genius Bar.\n\nResponsabilités principales\nDiagnostic et résolution : Identifier rapidement l'origine des pannes matérielles ou logicielles sur iPhone, iPad, Mac et Apple Watch à l'aide des outils de diagnostic Apple.\n\nRéparations matérielles : Effectuer des interventions techniques précises (remplacement d’écrans, batteries, composants internes) dans le strict respect des protocoles de sécurité et de qualité.\n\nAccompagnement client : Expliquer les problèmes techniques avec des mots simples, rassurer les clients et les conseiller sur la sauvegarde et l'utilisation optimale de leurs appareils.\n\nGestion des flux : Respecter les créneaux de rendez-vous du Genius Bar et maintenir un espace de travail technique propre, organisé et sécurisé.\n\nProfil recherché\nExpérience : Première expérience réussie dans le support technique, la maintenance informatique, le dépannage électronique ou le service client exigeant.\n\nCompétences techniques : Bonne maîtrise des systèmes d’exploitation iOS et macOS, aisance manuelle pour les réparations de précision et capacité à apprendre rapidement de nouvelles procédures techniques.\n\nQualités relationnelles : Empathie, patience, calme sous pression et excellent sens de l'écoute face à des clients parfois stressés par la perte ou la panne de leur appareil.\n\nDisponibilité : Grande flexibilité horaire, incluant le travail le samedi et certains jours fériés selon le planning du magasin.	fixed_term	12 mois	f	Madagascar	Tamatave	\N	\N	MGA	\N	2026-11-20	published	2026-11-15 15:48:07	2026-11-15 15:48:07	12	f
3	2	2	Stage — Ingénieur(e) Logiciel iOS / macOS (H/F)	Résumé du poste\nRejoignez les équipes d’ingénierie logicielle d’Apple pour concevoir, développer et optimiser les fonctionnalités qui équipent des millions d’appareils à travers le monde. Au sein d'une équipe agile à taille humaine, vous travaillerez sur des problématiques techniques concrètes liées aux performances, à la sécurité ou à l'expérience utilisateur sur iOS et macOS.\n\nMissions principales\nDéveloppement logiciel : Concevoir, coder et tester de nouvelles fonctionnalités ou améliorations d'architecture en Swift, Objective-C ou C++.\n\nOptimisation et débogage : Identifier et résoudre les goulots d'étranglement liés aux performances, à la consommation d'énergie et à la gestion de la mémoire.\n\nTests et qualité : Rédiger des tests unitaires et d'intégration automatisés pour garantir la stabilité et la fiabilité du code en production.\n\nCollaboration : Participer aux revues de code, aux réunions d'architecture et collaborer étroitement avec les équipes Design, QA (Assurance Qualité) et Produit.\n\nProfil recherché\nFormation : Étudiant(e) en dernière année d’école d’ingénieurs ou de Master en Informatique / Génie Logiciel.\n\nCompétences techniques : Solides bases en programmation orientée objet, structures de données et algorithmes. Une première expérience (projets personnels, stages précédents) avec Swift, Xcode, C/C++ ou le développement mobile est un fort atout.\n\nLangues : Maîtrise de l’anglais technique et courant indispensable pour échanger avec les équipes internationales (notamment en Californie).\n\nSavoir-être : Esprit analytique, autonomie, passion pour la qualité logicielle et souci du détail.	internship	3 mois	t	Madagascar	Mahajanga	\N	\N	MGA	\N	2026-11-20	closed	2026-11-15 15:46:50	2026-11-15 16:26:15	3	f
2	1	1	Alternance — Assistant(e) Marketing Digital & Communication (H/F)	Résumé du poste\nVous intégrerez l’équipe Marketing & Communication d’Apple pour la région France/Europe. Aux côtés de professionnels passionnés, vous participerez activement à la mise en œuvre des campagnes marketing locales, à la création de contenus engageants et à l'analyse des performances de nos actions de communication, tout en découvrant les valeurs et l'exigence de la marque.\n\nResponsabilités principales\nCampagnes de communication : Contribuer à la déclinaison et à l’adaptation des campagnes marketing (lancements de produits, services, événements éco-responsables) pour les canaux digitaux et sociaux.\n\nCréation de contenus : Participer à la rédaction, à la relecture et à la validation de contenus textuels et visuels destinés aux plateformes en ligne et aux supports de communication interne/externe.\n\nVeille et analyses : Réaliser des benchmarks de la concurrence, suivre les tendances du marché de la tech et analyser les performances des campagnes via des rapports réguliers.\n\nCoordination de projets : Collaborer au quotidien avec les équipes cross-fonctionnelles (design, relations publiques, retail) et les agences partenaires pour garantir le respect des délais et des guidelines de la marque.\n\nProfil recherché\nFormation : Actuellement en cours de validation d’un diplôme de niveau Bac+4/5 (École de commerce, Master en Marketing, Communication ou équivalent universitaire).\n\nCompétences : Excellentes capacités rédactionnelles en français et un anglais courant (environnement de travail international oblige). Maîtrise des outils bureautiques et sensibilité prononcée pour l'écosystème Apple et la tech.\n\nQualité personnelle : Curiosité, créativité, sens du détail, rigueur et fort esprit d'équipe. Capacité à évoluer dans un environnement exigeant et en constante évolution.	apprenticeship	7 mois	f	Madagascar	Antananarivo	600000	800000	MGA	\N	2026-11-20	closed	2026-11-15 15:44:00	2026-11-15 16:54:05	7	f
1	1	1	Spécialiste (H/F) — Apple Store	En tant que Spécialiste, vous êtes le premier point de contact des clients dans l’Apple Store. Votre rôle consiste à accueillir les visiteurs, comprendre leurs besoins et leur recommander les produits et services Apple les plus adaptés afin de créer une expérience client mémorable et de fidéliser la clientèle.\nResponsabilités principales\nConseil et vente : Identifier rapidement les besoins des clients, présenter les fonctionnalités des produits (iPhone, Mac, iPad, Apple Watch) et proposer des solutions complètes (accessoires, AppleCare+, abonnements).\n\nExpérience client : Offrir un accueil chaleureux, fluide et personnalisé, même en période de forte affluence.\n\nTravail d'équipe : Collaborer étroitement avec les autres membres de l'équipe (Genius, Créatifs, Experts) pour orienter les clients vers le bon interlocuteur.\n\nFormation continue : Se tenir constamment informé des dernières nouveautés matérielles, logicielles (iOS, macOS) et des offres de financement.\n\nQualifications requises\nExcellentes aptitudes en communication et capacité à s’adapter à des interlocuteurs variés.\n\nIntérêt marqué pour la technologie et la capacité à vulgariser des concepts techniques.\n\nExpérience réussie dans la vente au détail, le service client ou un environnement dynamique similaire.\n\nMaîtrise du français ; un niveau d’anglais conversationnel est un atout apprécié.\n\nFlexibilité horaire (disponibilité le week-end et en soirée selon les horaires d'ouverture du magasin).\n\nCe qu'Apple propose\nRémunération compétitive et programme d'achat d'actions pour les employés (ESPP).\n\nRemises importantes sur les produits Apple pour vous et vos proches.\n\nCouverture santé complète et avantages sociaux adaptés.\n\nParcours de formation continue et opportunités d'évolution au sein du réseau Apple Retail ou Corporate.	permanent	\N	f	Madagascar	Antananarivo	600000	\N	MGA	\N	2026-11-20	closed	2026-11-15 15:42:04	2026-11-15 17:19:54	\N	t
\.


--
-- Data for Name: jobs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.jobs (id, queue, payload, attempts, reserved_at, available_at, created_at) FROM stdin;
\.


--
-- Data for Name: languages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.languages (id, professional_profile_id, name, level, created_at, updated_at) FROM stdin;
1	4	ANGLAIS	conversational	2026-11-15 14:46:52	2026-11-15 14:46:52
2	5	Français	fluent	2026-11-15 15:03:25	2026-11-15 15:03:25
\.


--
-- Data for Name: match_interactions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.match_interactions (id, user_id, target_type, target_id, action, match_score_at_action, search_criteria, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: match_weights; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.match_weights (id, user_id, weight_skills, weight_location, weight_availability, weight_profile_type, weight_verified, weight_rating, weight_rate, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.messages (id, conversation_id, sender_id, body, attachment_path, created_at, updated_at, attachment_name, attachment_type) FROM stdin;
1	1	2	Bienvenue chez nous ! 🎓\n\nNous sommes ravis de vous accueillir pour votre stage en tant que « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) ».\n\nNous avons hâte de vous intégrer à l'équipe. N'hésitez pas à nous poser des questions sur votre arrivée, vos missions ou vos horaires.\n\nÀ très vite !	\N	2026-11-15 16:26:15	2026-11-15 16:26:15	\N	\N
2	1	2	Bienvenue chez nous ! 🎓\n\nNous sommes ravis de vous accueillir pour votre stage en tant que « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) ».\n\nNous avons hâte de vous intégrer à l'équipe. N'hésitez pas à nous poser des questions sur votre arrivée, vos missions ou vos horaires.\n\nÀ très vite !	\N	2026-11-15 16:32:07	2026-11-15 16:32:07	\N	\N
3	1	4	Merci beaucoup😇	\N	2026-11-15 16:44:46	2026-11-15 16:44:46	\N	\N
4	2	1	Bienvenue chez nous ! 🎓\n\nNous sommes ravis de vous accueillir pour votre alternance en tant que « Alternance — Assistant(e) Marketing Digital & Communication (H/F) ».\n\nNous avons hâte de vous intégrer à l'équipe. N'hésitez pas à nous poser des questions sur votre arrivée, vos missions ou vos horaires.\n\nÀ très vite !	\N	2026-11-15 16:54:06	2026-11-15 16:54:06	\N	\N
5	3	1	Bienvenue dans l'équipe ! 🎉\n\nNous sommes très heureux de vous compter parmi nous en tant que « Spécialiste (H/F) — Apple Store » (CDI).\n\nNous sommes convaincus que vos compétences seront un véritable atout pour notre entreprise. N'hésitez pas à nous contacter ici pour discuter des détails de votre prise de poste.\n\nExcellente journée à vous !	\N	2026-11-15 17:19:54	2026-11-15 17:19:54	\N	\N
6	5	1	Bienvenue dans le groupe de la mission « Renfort Développeur Web Full-Stack (React / Laravel) » !\n\nVoici les consignes de l'entreprise :\nNous recherchons un développeur web full-stack pour renforcer notre équipe produit sur une mission de 3 mois. Vous interviendrez sur la conception de nouvelles fonctionnalités front-end (React, Tailwind CSS), l'optimisation de nos API REST sous Laravel et la maintenance de la base de données MySQL. Une bonne maîtrise de Git et une expérience en environnement Agile sont souhaitées. Démarrage immédiat en télétravail ou hybride.\n\nN'hésitez pas à poser vos questions ici. Bon travail à tous !	\N	2026-11-15 22:49:32	2026-11-15 22:49:32	\N	\N
7	5	1	📢 **Apple** a ajouté **Diary Rasoanaivo** au groupe pour la mission « Renfort Développeur Web Full-Stack (React / Laravel) ». Bienvenue !	\N	2026-11-15 23:06:09	2026-11-15 23:06:09	\N	\N
\.


--
-- Data for Name: migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.migrations (id, migration, batch) FROM stdin;
1	0001_01_01_000000_create_users_table	1
2	0001_01_01_000001_create_cache_table	1
3	0001_01_01_000002_create_jobs_table	1
4	2026_08_31_183415_create_personal_access_tokens_table	1
5	2026_09_01_054839_add_role_and_profile_fields_to_users_table	1
6	2026_09_01_054900_create_companies_table	1
7	2026_09_01_054913_create_universities_table	1
8	2026_09_01_054924_create_skill_categories_table	1
9	2026_09_01_055015_create_skills_table	1
10	2026_09_01_055027_create_professional_profiles_table	1
11	2026_09_01_055037_create_profile_skills_table	1
12	2026_09_01_065657_create_availability_windows_table	1
13	2026_09_01_065750_create_portfolios_table	1
14	2026_09_01_065806_create_portfolio_projects_table	1
15	2026_09_01_121242_create_resource_offers_table	1
16	2026_09_01_122915_create_resource_requests_table	1
17	2026_09_01_123041_create_resource_request_skill_table	1
18	2026_09_01_123246_create_proposals_table	1
19	2026_09_01_123402_create_missions_table	1
20	2026_09_02_175837_create_job_offers_table	1
21	2026_09_02_175847_create_job_offer_skill_table	1
22	2026_09_02_175857_create_applications_table	1
23	2026_09_02_190042_create_conversations_table	1
24	2026_09_02_190054_create_conversation_participants_table	1
25	2026_09_02_190104_create_messages_table	1
26	2026_09_02_190112_create_notifications_table	1
27	2026_09_02_190120_create_ratings_table	1
28	2026_09_02_190127_create_verification_requests_table	1
29	2026_09_02_190139_create_documents_table	1
30	2026_09_03_175946_add_avatar_to_professional_profiles_table	1
31	2026_09_07_083522_add_soft_deletes_to_users_table	1
32	2026_09_07_130623_add_soft_deletes_to_companies_table	1
33	2026_09_07_131225_create_company_members_table	1
34	2026_09_07_143444_add_soft_deletes_to_verification_requests_table	1
35	2026_09_08_071921_create_employees_table	1
36	2026_09_08_073144_modify_employees_table_for_guest	1
37	2026_09_08_075346_add_social_links_to_professional_profiles_table	1
38	2026_09_08_075357_create_experiences_table	1
39	2026_09_08_075418_create_educations_table	1
40	2026_09_08_075433_create_certifications_table	1
41	2026_09_08_075443_create_languages_table	1
42	2026_09_08_173031_add_fields_to_portfolio_projects_table	1
43	2026_09_08_183738_add_theme_to_portfolios_table	1
44	2026_09_10_114959_add_fields_to_skill_categories_table	1
45	2026_09_10_115008_add_fields_to_skills_table	1
46	2026_09_10_115026_add_notes_to_profile_skills_table	1
47	2026_09_10_123445_add_fields_to_availability_windows_table	1
48	2026_09_10_194831_add_fields_to_resource_offers_table	1
49	2026_09_11_092219_add_first_last_name_to_users	1
50	2026_09_13_082509_add_data_to_notifications_table	1
51	2026_09_13_083505_add_resource_offer_id_to_missions_table	1
52	2026_09_13_084538_make_proposal_id_nullable_on_missions_table	1
53	2026_09_13_085200_make_mission_foreign_keys_nullable	1
54	2026_09_13_113457_add_pending_employee_status_to_missions	1
55	2026_09_14_112953_create_saved_searches_table	1
56	2026_09_14_113002_create_match_interactions_table	1
57	2026_09_14_113003_create_match_weights_table	1
58	2026_09_15_124221_add_p09_fields_to_resource_requests_table	1
59	2026_09_15_124230_update_status_enum_in_resource_requests	1
60	2026_09_17_120110_add_p011_fields_to_proposals_table	1
61	2026_09_17_123244_add_metadata_to_documents_table	1
62	2026_09_21_061157_fix_proposals_status_check_constraint	1
63	2026_09_22_123321_add_preferences_to_users_table	1
64	2026_09_23_074817_add_young_talent_fields_to_educations_table	1
65	2026_09_23_074902_add_project_type_to_portfolio_projects_table	1
66	2026_09_23_074922_add_young_talent_fields_to_professional_profiles_table	1
67	2026_09_23_120232_add_tracking_fields_to_applications_table	1
68	2026_09_24_073120_add_interview_fields_to_applications_table	1
69	2026_10_01_081415_add_interview_reminder_sent_to_applications_table	1
70	2026_10_01_113630_add_attachment_to_messages_table	1
71	2026_10_01_120129_add_is_archived_to_conversation_participants_table	1
72	2026_10_01_124457_enrich_documents_table_for_p023	1
73	2026_10_01_124526_create_document_versions_table	1
74	2026_10_01_124545_create_document_history_table	1
75	2026_10_01_130126_fix_documents_check_constraints	1
76	2026_10_01_130439_add_soft_deletes_to_documents_table	1
77	2026_10_05_070613_add_cover_path_to_professional_profiles_table	1
78	2026_10_05_122714_add_photo_path_to_employees_table	1
79	2026_10_07_063244_create_offer_interactions_tables	1
80	2026_10_08_121127_make_company_id_nullable_on_resource_requests	1
81	2026_10_08_123754_create_resource_request_interactions_tables	1
82	2026_10_08_125305_add_shares_count_to_resource_requests_table	1
83	2026_10_13_132511_add_oauth_fields_to_users_table	1
84	2026_10_15_060631_add_last_login_at_to_users_table	1
85	2026_10_15_130742_add_resource_requests_last_seen_to_users_table	1
86	2026_10_16_123706_create_skill_aliases_table	1
87	2026_10_16_131956_allow_null_proposed_by_company_on_proposals	1
88	2026_10_16_133422_add_proposals_last_seen_at_to_users	1
89	2026_10_16_143314_make_supplying_company_nullable_on_missions	1
90	2026_10_21_175444_add_job_offer_id_to_proposals_table	1
91	2026_10_21_195021_update_missions_table_make_supplying_company_nullable	1
92	2026_10_26_071723_add_is_trial_to_missions_table	1
93	2026_10_26_114540_add_interview_fields_to_proposals_and_missions	1
94	2026_10_26_124753_add_contract_type_to_resource_requests_table	1
95	2026_10_26_125004_make_end_at_nullable_in_resource_requests_table	1
96	2026_10_26_125945_make_end_at_nullable_in_missions_table	1
97	2026_10_26_130125_update_missions_status_check_constraint	1
98	2026_10_29_135826_add_title_and_job_offer_id_to_missions_table	1
99	2026_10_30_041134_add_sharing_fields_to_resource_offers_table	1
100	2026_11_08_091955_add_mission_type_to_resource_requests_table	1
101	2026_11_08_164931_add_contract_logic_to_employees_table	1
102	2026_11_10_001642_add_interview_mode_and_link_to_proposals_table	1
103	2026_11_11_140950_create_resource_request_views_table	1
104	2026_11_12_094147_create_resource_offer_waitlists_table	1
105	2026_11_12_143120_add_started_at_to_missions_table	1
106	2026_11_13_090418_create_resource_offer_waitlists_table	1
107	2026_11_16_145442_create_university_module_tables	2
108	2026_11_18_062413_set_theme_preference_default_light_to_users_table	3
109	2026_11_18_093239_add_size_to_universities_table	4
110	2026_11_18_100342_add_size_and_sector_to_universities_table	5
111	2026_11_18_105140_add_campus_to_universities_table	6
112	2026_11_18_160300_create_university_resource_offers_table	7
113	2026_11_18_160626_fix_university_resource_offer_students_table	8
114	2026_11_19_103419_create_university_resource_interests_table	9
\.


--
-- Data for Name: missions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.missions (id, proposal_id, requesting_company_id, supplying_company_id, professional_profile_id, start_at, end_at, workload_percent, remote, status, created_at, updated_at, resource_offer_id, is_trial, trial_ends_at, title, job_offer_id, contract_type, started_at) FROM stdin;
2	\N	2	\N	4	2026-11-15	2027-02-15	100	t	planned	2026-11-15 16:32:07	2026-11-15 16:32:07	\N	f	\N	Stage — Ingénieur(e) Logiciel iOS / macOS (H/F)	3	internship	\N
1	\N	2	\N	4	2026-11-15	2027-02-15	100	t	active	2026-11-15 16:26:15	2026-11-15 16:43:01	\N	f	\N	Stage — Ingénieur(e) Logiciel iOS / macOS (H/F)	3	internship	2026-11-15 16:43:01
4	\N	1	\N	6	2026-11-15	\N	100	f	active	2026-11-15 17:19:54	2026-11-15 17:31:19	\N	f	2026-12-15	Spécialiste (H/F) — Apple Store	1	permanent	\N
5	1	1	\N	8	2026-11-20	2027-11-20	60	f	active	2026-11-15 22:49:31	2026-11-15 22:49:50	\N	f	\N	Renfort Développeur Web Full-Stack (React / Laravel)	\N	fixed_term	2026-11-15 22:49:50
3	\N	1	\N	5	2026-11-15	2027-06-15	100	f	completed	2026-11-15 16:54:05	2026-11-15 22:52:41	\N	f	\N	Alternance — Assistant(e) Marketing Digital & Communication (H/F)	2	apprenticeship	2026-11-15 16:54:35
6	2	1	\N	5	2026-11-20	2027-11-20	60	f	active	2026-11-15 23:06:09	2026-11-15 23:06:34	\N	f	\N	Renfort Développeur Web Full-Stack (React / Laravel)	\N	fixed_term	2026-11-15 23:06:34
7	4	1	2	9	2026-11-20	2027-05-19	100	f	completed	2026-11-16 00:27:09	2026-11-16 08:55:22	2	f	\N	Responsable Marketing disponible pour 6 mois	\N	\N	2026-11-16 00:34:00
8	5	3	2	9	2026-11-20	2027-05-19	100	t	active	2026-11-16 16:03:04	2026-11-16 16:04:31	2	f	\N	Responsable Marketing disponible pour 6 mois	\N	\N	2026-11-16 16:04:31
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.notifications (id, user_id, type, title, body, subject_type, subject_id, read_at, created_at, updated_at, data) FROM stdin;
2	3	offer_liked	❤️ Nouveau J'aime	Lucas Rakoto a aimé votre offre « echnicien(ne) Support Technique — Genius (H/F) »	App\\Models\\JobOffer	4	\N	2026-11-15 16:01:38	2026-11-15 16:01:38	{"url":"\\/company#offer-4","offer_id":4}
1	2	offer_liked	❤️ Nouveau J'aime	Lucas Rakoto a aimé votre offre « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) »	App\\Models\\JobOffer	3	2026-11-15 16:04:21	2026-11-15 16:01:36	2026-11-15 16:04:21	{"url":"\\/company#offer-3","offer_id":3}
3	2	new_application	📥 Nouvelle candidature reçue	Lucas Rakoto a postulé à « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) »	App\\Models\\Application	1	2026-11-15 16:05:33	2026-11-15 16:03:35	2026-11-15 16:05:33	{"url":"\\/job-offers\\/3\\/applications","application_id":1}
4	4	application_shortlisted	🎉 Vous êtes présélectionné(e) !	TotalEnergies a présélectionné votre candidature pour « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) »	App\\Models\\Application	1	2026-11-15 16:05:58	2026-11-15 16:05:21	2026-11-15 16:05:58	{"url":"\\/applications\\/1","application_id":1,"status":"shortlisted"}
5	4	application_interview	📅 Entretien programmé	TotalEnergies vous propose un entretien pour « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) »	App\\Models\\Application	1	2026-11-15 16:14:24	2026-11-15 16:07:20	2026-11-15 16:14:24	{"url":"\\/applications\\/1","interview_at":"2026-11-17T08:00:00.000000Z","interview_link":"http:\\/\\/192.168.1.2:5173\\/interview\\/TalentShare-Entretien-1?name=Lucas+Rakoto&email=lucas%40gmail.com&role=candidate"}
9	4	application_accepted	✅ Candidature acceptée	Félicitations ! TotalEnergies a accepté votre candidature pour « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) ». Bienvenue dans l'équipe !	App\\Models\\Application	1	2026-11-15 16:32:27	2026-11-15 16:32:07	2026-11-15 16:32:27	{"url":"\\/applications\\/1","application_id":1,"status":"accepted"}
8	4	mission_accepted	🚀 La mission a démarré !	La mission « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) » a officiellement commencé. Bon courage !	App\\Models\\Mission	1	2026-11-15 16:32:54	2026-11-15 16:29:24	2026-11-15 16:32:54	{"url":"\\/missions\\/1","mission_id":1}
7	4	mission_accepted	🚀 La mission a démarré !	La mission « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) » a officiellement commencé. Bon courage !	App\\Models\\Mission	1	2026-11-15 16:33:00	2026-11-15 16:29:20	2026-11-15 16:33:00	{"url":"\\/missions\\/1","mission_id":1}
6	4	application_accepted	✅ Candidature acceptée	Félicitations ! TotalEnergies a accepté votre candidature pour « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) ». Bienvenue dans l'équipe !	App\\Models\\Application	1	2026-11-15 16:33:03	2026-11-15 16:26:15	2026-11-15 16:33:03	{"url":"\\/applications\\/1","application_id":1,"status":"accepted"}
12	4	mission_accepted	🚀 La mission a démarré !	La mission « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) » a officiellement commencé. Bon courage !	App\\Models\\Mission	1	2026-11-15 16:38:11	2026-11-15 16:37:14	2026-11-15 16:38:11	{"url":"\\/missions\\/1","mission_id":1}
14	4	mission_accepted	🚀 La mission a démarré !	La mission « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) » a officiellement commencé. Bon courage !	App\\Models\\Mission	1	2026-11-15 16:44:04	2026-11-15 16:43:01	2026-11-15 16:44:04	{"url":"\\/missions\\/1","mission_id":1}
13	4	mission_accepted	🚀 La mission a démarré !	La mission « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) » a officiellement commencé. Bon courage !	App\\Models\\Mission	1	2026-11-15 16:44:06	2026-11-15 16:39:35	2026-11-15 16:44:06	{"url":"\\/missions\\/1","mission_id":1}
11	4	mission_accepted	🚀 La mission a démarré !	La mission « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) » a officiellement commencé. Bon courage !	App\\Models\\Mission	2	2026-11-15 16:44:09	2026-11-15 16:36:44	2026-11-15 16:44:09	{"url":"\\/missions\\/2","mission_id":2}
10	4	mission_accepted	🚀 La mission a démarré !	La mission « Stage — Ingénieur(e) Logiciel iOS / macOS (H/F) » a officiellement commencé. Bon courage !	App\\Models\\Mission	2	2026-11-15 16:44:12	2026-11-15 16:33:49	2026-11-15 16:44:12	{"url":"\\/missions\\/2","mission_id":2}
15	2	new_message	💬 Nouveau message	Lucas Rakoto : Merci beaucoup😇	App\\Models\\Message	3	2026-11-15 16:44:59	2026-11-15 16:44:46	2026-11-15 16:44:59	{"conversation_id":1}
17	5	application_accepted	✅ Candidature acceptée	Félicitations ! Apple a accepté votre candidature pour « Alternance — Assistant(e) Marketing Digital & Communication (H/F) ». Bienvenue dans l'équipe !	App\\Models\\Application	2	\N	2026-11-15 16:54:06	2026-11-15 16:54:06	{"url":"\\/applications\\/2","application_id":2,"status":"accepted"}
16	1	new_application	📥 Nouvelle candidature reçue	Diary Rasoanaivo a postulé à « Alternance — Assistant(e) Marketing Digital & Communication (H/F) »	App\\Models\\Application	2	2026-11-15 16:54:43	2026-11-15 16:52:43	2026-11-15 16:54:43	{"url":"\\/job-offers\\/2\\/applications","application_id":2}
18	5	mission_accepted	🚀 La mission a démarré !	La mission « Alternance — Assistant(e) Marketing Digital & Communication (H/F) » a officiellement commencé. Bon courage !	App\\Models\\Mission	3	2026-11-15 17:17:41	2026-11-15 16:54:35	2026-11-15 17:17:41	{"url":"\\/missions\\/3","mission_id":3}
19	1	new_application	📥 Nouvelle candidature reçue	Marc Andriamanantsoa a postulé à « Spécialiste (H/F) — Apple Store »	App\\Models\\Application	3	2026-11-15 17:19:16	2026-11-15 17:18:59	2026-11-15 17:19:16	{"url":"\\/job-offers\\/1\\/applications","application_id":3}
20	6	application_accepted	✅ Candidature acceptée	Félicitations ! Apple a accepté votre candidature pour « Spécialiste (H/F) — Apple Store ». Bienvenue dans l'équipe !	App\\Models\\Application	3	2026-11-15 17:20:32	2026-11-15 17:19:54	2026-11-15 17:20:32	{"url":"\\/applications\\/3","application_id":3,"status":"accepted"}
21	6	mission_accepted	🎉 Période d'essai validée !	Félicitations, vous êtes maintenant salarié chez Apple en CDI.	App\\Models\\Mission	4	2026-11-15 17:31:49	2026-11-15 17:31:19	2026-11-15 17:31:49	{"url":"\\/missions\\/4","mission_id":4}
22	1	resource_request_published_self	✅ Votre besoin a été publié	Votre demande « Renfort Développeur Web Full-Stack (React / Laravel) » est maintenant en ligne.	App\\Models\\ResourceRequest	1	\N	2026-11-15 17:40:05	2026-11-15 17:40:05	{"url":"\\/resource-requests\\/1","resource_request_id":1,"actor_id":1}
23	1	request_liked	❤️ Nouveau J'aime	Diary Rasoanaivo a aimé votre demande « Renfort Développeur Web Full-Stack (React / Laravel) »	App\\Models\\ResourceRequest	1	\N	2026-11-15 17:51:12	2026-11-15 17:51:12	{"url":"\\/resource-requests\\/1","request_id":1,"actor_id":5}
24	1	request_liked	❤️ Nouveau J'aime	Diary Rasoanaivo a aimé votre demande « Renfort Développeur Web Full-Stack (React / Laravel) »	App\\Models\\ResourceRequest	1	\N	2026-11-15 22:09:32	2026-11-15 22:09:32	{"url":"\\/resource-requests\\/1","request_id":1,"actor_id":5}
25	1	request_liked	❤️ Nouveau J'aime	Diary Rasoanaivo a aimé votre demande « Renfort Développeur Web Full-Stack (React / Laravel) »	App\\Models\\ResourceRequest	1	\N	2026-11-15 22:09:36	2026-11-15 22:09:36	{"url":"\\/resource-requests\\/1","request_id":1,"actor_id":5}
26	1	request_liked	❤️ Nouveau J'aime	Diary Rasoanaivo a aimé votre demande « Renfort Développeur Web Full-Stack (React / Laravel) »	App\\Models\\ResourceRequest	1	\N	2026-11-15 22:09:38	2026-11-15 22:09:38	{"url":"\\/resource-requests\\/1","request_id":1,"actor_id":5}
27	1	request_liked	❤️ Nouveau J'aime	Diary Rasoanaivo a aimé votre demande « Renfort Développeur Web Full-Stack (React / Laravel) »	App\\Models\\ResourceRequest	1	\N	2026-11-15 22:09:40	2026-11-15 22:09:40	{"url":"\\/resource-requests\\/1","request_id":1,"actor_id":5}
28	1	request_liked	❤️ Nouveau J'aime	Diary Rasoanaivo a aimé votre demande « Renfort Développeur Web Full-Stack (React / Laravel) »	App\\Models\\ResourceRequest	1	\N	2026-11-15 22:09:47	2026-11-15 22:09:47	{"url":"\\/resource-requests\\/1","request_id":1,"actor_id":5}
29	1	proposal_received	📥 Nouvelle proposition reçue	Miariniaina Anthony Naivoson Rakotondrasoa a postulé à votre demande	App\\Models\\Proposal	1	\N	2026-11-15 22:39:42	2026-11-15 22:39:42	{"url":"\\/proposals\\/1","proposal_id":1,"match_score":15}
30	8	new_application	Candidature envoyée à la demande	Vous avez postulé à « Renfort Développeur Web Full-Stack (React / Laravel) »	App\\Models\\ResourceRequest	1	\N	2026-11-15 22:39:42	2026-11-15 22:39:42	{"url":"\\/proposals\\/1","proposal_id":1,"actor_id":8}
31	1	request_liked	❤️ Nouveau J'aime	Miariniaina Anthony Naivoson Rakotondrasoa a aimé votre demande « Renfort Développeur Web Full-Stack (React / Laravel) »	App\\Models\\ResourceRequest	1	2026-11-15 22:43:17	2026-11-15 22:42:46	2026-11-15 22:43:17	{"url":"\\/resource-requests\\/1","request_id":1,"actor_id":8}
32	8	interview_scheduled	📅 Entretien planifié	Apple vous convie à un entretien le 20/11/2026 à 19:50.	App\\Models\\Proposal	1	2026-11-15 22:47:00	2026-11-15 22:46:44	2026-11-15 22:47:00	{"url":"\\/proposals\\/1","proposal_id":1}
33	8	mission_created	🎉 Entretien validé : mission créée	Votre entretien est validé. Votre mission est créée du 20/11/2026 au 20/11/2027.	App\\Models\\Mission	5	\N	2026-11-15 22:49:32	2026-11-15 22:49:32	{"url":"\\/missions\\/5","mission_id":5}
34	8	mission_accepted	🚀 La mission a démarré !	La mission « Renfort Développeur Web Full-Stack (React / Laravel) » a officiellement commencé. Bon courage !	App\\Models\\Mission	5	2026-11-15 22:50:54	2026-11-15 22:49:50	2026-11-15 22:50:54	{"url":"\\/missions\\/5","mission_id":5}
36	5	new_rating	⭐ Nouvelle évaluation reçue	Vous avez reçu une évaluation pour la mission « Alternance — Assistant(e) Marketing Digital & Communication (H/F) ».	App\\Models\\Mission	3	\N	2026-11-15 23:00:31	2026-11-15 23:00:31	{"url":"\\/missions\\/3","mission_id":3}
37	1	new_rating	⭐ Nouvelle évaluation reçue	Vous avez reçu une évaluation pour la mission « Alternance — Assistant(e) Marketing Digital & Communication (H/F) ».	App\\Models\\Mission	3	\N	2026-11-15 23:01:05	2026-11-15 23:01:05	{"url":"\\/missions\\/3","mission_id":3}
39	5	new_application	Candidature envoyée à la demande	Vous avez postulé à « Renfort Développeur Web Full-Stack (React / Laravel) »	App\\Models\\ResourceRequest	1	\N	2026-11-15 23:02:07	2026-11-15 23:02:07	{"url":"\\/proposals\\/2","proposal_id":2,"actor_id":5}
38	1	proposal_received	📥 Nouvelle proposition reçue	Diary Rasoanaivo a postulé à votre demande	App\\Models\\Proposal	2	2026-11-15 23:03:52	2026-11-15 23:02:07	2026-11-15 23:03:52	{"url":"\\/proposals\\/2","proposal_id":2,"match_score":15}
40	5	interview_scheduled	📅 Entretien planifié	Apple vous convie à un entretien le 19/11/2026 à 10:35.	App\\Models\\Proposal	2	2026-11-15 23:05:17	2026-11-15 23:04:42	2026-11-15 23:05:17	{"url":"\\/proposals\\/2","proposal_id":2}
35	5	mission_completed	⚠️ Mission clôturée de manière anticipée	La mission « Alternance — Assistant(e) Marketing Digital & Communication (H/F) » a été clôturée avant son terme par Apple. Nous sommes désolés pour ce désagrément.	App\\Models\\Mission	3	2026-11-15 23:05:42	2026-11-15 22:52:41	2026-11-15 23:05:42	{"url":"\\/missions\\/3","mission_id":3}
41	8	new_collaborator	👥 Nouveau collaborateur	Un nouveau membre a rejoint la mission « Renfort Développeur Web Full-Stack (React / Laravel) ».	App\\Models\\Mission	6	\N	2026-11-15 23:06:09	2026-11-15 23:06:09	{"url":"\\/missions\\/6"}
42	5	mission_created	🎉 Entretien validé : mission créée	Votre entretien est validé. Votre mission est créée du 20/11/2026 au 20/11/2027.	App\\Models\\Mission	6	\N	2026-11-15 23:06:09	2026-11-15 23:06:09	{"url":"\\/missions\\/6","mission_id":6}
43	5	mission_accepted	🚀 La mission a démarré !	La mission « Renfort Développeur Web Full-Stack (React / Laravel) » a officiellement commencé. Bon courage !	App\\Models\\Mission	6	2026-11-15 23:06:43	2026-11-15 23:06:34	2026-11-15 23:06:43	{"url":"\\/missions\\/6","mission_id":6}
44	3	resource_offer_published	📢 Nouveaux talents disponibles	Apple met 1 talent à disposition.	App\\Models\\ResourceOffer	1	\N	2026-11-15 23:20:43	2026-11-15 23:20:43	{"url":"\\/resource-offers\\/browse"}
45	2	resource_offer_published	📢 Nouveaux talents disponibles	Apple met 1 talent à disposition.	App\\Models\\ResourceOffer	1	\N	2026-11-15 23:20:43	2026-11-15 23:20:43	{"url":"\\/resource-offers\\/browse"}
46	3	resource_offer_published	📢 Nouveaux talents disponibles	TotalEnergies met 1 talent à disposition.	App\\Models\\ResourceOffer	2	\N	2026-11-16 00:22:24	2026-11-16 00:22:24	{"url":"\\/resource-offers\\/browse"}
47	1	resource_offer_published	📢 Nouveaux talents disponibles	TotalEnergies met 1 talent à disposition.	App\\Models\\ResourceOffer	2	\N	2026-11-16 00:22:24	2026-11-16 00:22:24	{"url":"\\/resource-offers\\/browse"}
48	2	proposal_received	📩 Nouvelle proposition de collaboration	Apple souhaite accueillir RAKOTOARIMANANA Harena Mariella du 20/11/2026 au 19/05/2027.	App\\Models\\Proposal	4	\N	2026-11-16 00:25:41	2026-11-16 00:25:41	{"url":"\\/proposals\\/4","proposal_id":4}
50	1	proposal_accepted	✅ Proposition acceptée !	TotalEnergies a accepté votre proposition. En attente de l’accord du salarié.	App\\Models\\Proposal	4	\N	2026-11-16 00:27:09	2026-11-16 00:27:09	{"url":"\\/proposals\\/4","proposal_id":4}
49	9	mission_pending_approval	🎯 Nouvelle mission proposée	TotalEnergies souhaite vous prêter à Apple. En attente de votre accord.	App\\Models\\Mission	7	2026-11-16 00:28:01	2026-11-16 00:27:09	2026-11-16 00:28:01	{"url":"\\/missions\\/7","mission_id":7}
51	9	mission_accepted	✅ Mission acceptée	Vous avez accepté la mission « Responsable Marketing disponible pour 6 mois » du 20/11/2026 au 19/05/2027. Préparez-vous !	App\\Models\\Mission	7	\N	2026-11-16 00:28:11	2026-11-16 00:28:11	{"url":"\\/missions\\/7","mission_id":7}
53	1	mission_accepted	✅ Mission acceptée	Le salarié a accepté la mission. Elle peut démarrer.	App\\Models\\Mission	7	2026-11-16 00:29:04	2026-11-16 00:28:11	2026-11-16 00:29:04	\N
52	2	mission_accepted	✅ Mission acceptée	RAKOTOARIMANANA Harena Mariella a accepté la mission du 20/11/2026 au 19/05/2027.	App\\Models\\Mission	7	2026-11-16 00:33:49	2026-11-16 00:28:11	2026-11-16 00:33:49	\N
54	9	mission_accepted	🚀 La mission a démarré !	La mission « Responsable Marketing disponible pour 6 mois » a officiellement commencé. Bon courage !	App\\Models\\Mission	7	\N	2026-11-16 00:34:00	2026-11-16 00:34:00	{"url":"\\/missions\\/7","mission_id":7}
55	2	talent_waitlist_joined	⏳ Une entreprise attend votre talent	Air France-KLM a rejoint la liste d'attente pour RAKOTOARIMANANA Harena Mariella.	App\\Models\\ResourceOffer	2	2026-11-16 00:42:11	2026-11-16 00:39:32	2026-11-16 00:42:11	{"url":"\\/resource-offers\\/browse?tab=pool"}
57	9	mission_completed	⚠️ Mission clôturée de manière anticipée	La mission « Responsable Marketing disponible pour 6 mois » a été clôturée avant son terme par Apple. Nous sommes désolés pour ce désagrément.	App\\Models\\Mission	7	\N	2026-11-16 08:55:22	2026-11-16 08:55:22	{"url":"\\/missions\\/7","mission_id":7}
58	2	mission_completed	⚠️ Mission clôturée de manière anticipée	Apple a clôturé la mission « Responsable Marketing disponible pour 6 mois » pour RAKOTOARIMANANA Harena Mariella. (Clôture anticipée)	App\\Models\\Mission	7	\N	2026-11-16 08:55:22	2026-11-16 08:55:22	{"url":"\\/missions\\/7","mission_id":7}
56	3	talent_available	🎉 RAKOTOARIMANANA Harena Mariella est de nouveau disponible	Le talent que vous attendiez chez TotalEnergies vient de se libérer. Soyez le premier à le proposer.	App\\Models\\ResourceOffer	2	2026-11-16 08:56:32	2026-11-16 08:55:22	2026-11-16 08:56:32	{"url":"\\/resource-offers\\/browse?offer=2"}
59	2	proposal_received	📩 Nouvelle proposition de collaboration	Air France-KLM souhaite accueillir RAKOTOARIMANANA Harena Mariella du 20/11/2026 au 19/05/2027.	App\\Models\\Proposal	5	2026-11-16 16:02:18	2026-11-16 16:01:46	2026-11-16 16:02:18	{"url":"\\/proposals\\/5","proposal_id":5}
61	3	proposal_accepted	✅ Proposition acceptée !	TotalEnergies a accepté votre proposition. En attente de l’accord du salarié.	App\\Models\\Proposal	5	\N	2026-11-16 16:03:04	2026-11-16 16:03:04	{"url":"\\/proposals\\/5","proposal_id":5}
60	9	mission_pending_approval	🎯 Nouvelle mission proposée	TotalEnergies souhaite vous prêter à Air France-KLM. En attente de votre accord.	App\\Models\\Mission	8	2026-11-16 16:04:03	2026-11-16 16:03:04	2026-11-16 16:04:03	{"url":"\\/missions\\/8","mission_id":8}
62	9	mission_accepted	✅ Mission acceptée	Vous avez accepté la mission « Responsable Marketing disponible pour 6 mois » du 20/11/2026 au 19/05/2027. Préparez-vous !	App\\Models\\Mission	8	\N	2026-11-16 16:04:10	2026-11-16 16:04:10	{"url":"\\/missions\\/8","mission_id":8}
63	2	mission_accepted	✅ Mission acceptée	RAKOTOARIMANANA Harena Mariella a accepté la mission du 20/11/2026 au 19/05/2027.	App\\Models\\Mission	8	2026-11-16 16:04:27	2026-11-16 16:04:10	2026-11-16 16:04:27	\N
64	3	mission_accepted	✅ Mission acceptée	Le salarié a accepté la mission. Elle peut démarrer.	App\\Models\\Mission	8	2026-11-16 16:05:27	2026-11-16 16:04:10	2026-11-16 16:05:27	\N
65	9	mission_accepted	🚀 La mission a démarré !	La mission « Responsable Marketing disponible pour 6 mois » a officiellement commencé. Bon courage !	App\\Models\\Mission	8	2026-11-16 16:06:22	2026-11-16 16:04:31	2026-11-16 16:06:22	{"url":"\\/missions\\/8","mission_id":8}
66	4	university_student_verified	Statut étudiant vérifié	Ecole Nationale de l'Informatique a certifié votre statut d'étudiant.	\N	\N	\N	2026-11-18 14:45:04	2026-11-18 14:45:04	{"university_id":10}
67	13	university_resource_interest	Nouvelle demande d'entreprise	TotalEnergies souhaite accueillir : 1 étudiant en Informatique générale (L3), stage de 3 mois.	\N	\N	\N	2026-11-19 11:45:36	2026-11-19 11:45:36	{"interest_id":1,"offer_id":3}
68	15	university_resource_interest	Nouvelle demande d'entreprise	TotalEnergies souhaite accueillir : 1 étudiant en Informatique générale (L3), stage de 3 mois.	\N	\N	\N	2026-11-19 11:45:36	2026-11-19 11:45:36	{"interest_id":1,"offer_id":3}
69	16	university_student_verified	Statut étudiant vérifié	Ecole Nationale de l'Informatique a certifié votre statut d'étudiant.	\N	\N	\N	2026-11-20 08:05:45	2026-11-20 08:05:45	{"university_id":10}
70	13	university_resource_interest	Nouvelle demande d'entreprise	TotalEnergies souhaite accueillir : 1 étudiant en Génie logiciel et base de données (L3), mission de 2 mois.	\N	\N	\N	2026-11-20 08:25:59	2026-11-20 08:25:59	{"interest_id":2,"offer_id":4}
71	15	university_resource_interest	Nouvelle demande d'entreprise	TotalEnergies souhaite accueillir : 1 étudiant en Génie logiciel et base de données (L3), mission de 2 mois.	\N	\N	\N	2026-11-20 08:25:59	2026-11-20 08:25:59	{"interest_id":2,"offer_id":4}
72	16	university_student_placed	Une entreprise vous accueille	TotalEnergies a retenu votre profil pour « 1 étudiant en Génie logiciel et base de données (L3), mission de 2 mois ».	\N	\N	\N	2026-11-20 08:32:11	2026-11-20 08:32:11	{"offer_id":4}
73	2	university_resource_accepted	Demande acceptée	Ecole Nationale de l'Informatique a accepté votre demande pour « 1 étudiant en Génie logiciel et base de données (L3), mission de 2 mois » : 1 étudiant(s) vous sont attribués.	\N	\N	\N	2026-11-20 08:32:11	2026-11-20 08:32:11	{"offer_id":4}
\.


--
-- Data for Name: offer_comments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.offer_comments (id, job_offer_id, user_id, content, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: offer_likes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.offer_likes (id, job_offer_id, user_id, created_at, updated_at) FROM stdin;
1	3	4	2026-11-15 16:01:36	2026-11-15 16:01:36
3	3	2	2026-11-15 16:04:27	2026-11-15 16:04:27
4	4	3	2026-11-17 10:12:11	2026-11-17 10:12:11
\.


--
-- Data for Name: password_reset_tokens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.password_reset_tokens (email, token, created_at) FROM stdin;
cléement72@gmail.com	$2y$12$Njyaez2KYy/nhBDvlKlcAu26HrMC5A557NSA0dCMU3exyuX5Qv1ku	2026-11-18 15:04:34
ravakahanta@gmail.com	$2y$12$g1Xe294MX4aOAbGLLJGDKuZXP3i/o7YX62WuqdgzfZlOlfa3TtP.e	2026-11-18 15:07:25
\.


--
-- Data for Name: personal_access_tokens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.personal_access_tokens (id, tokenable_type, tokenable_id, name, token, abilities, last_used_at, expires_at, created_at, updated_at) FROM stdin;
6	App\\Models\\User	6	talentshare	5849d7fd7d7aec74318a7d5df937fb737ec2395f290b1cf6c89122e6a663ea6d	["*"]	2026-11-15 15:34:49	\N	2026-11-15 15:06:31	2026-11-15 15:34:49
5	App\\Models\\User	5	talentshare	e21b54d0436ae1739e91d53aa82a6633c464c33222a3347bd2d6fe7548a0d4c3	["*"]	2026-11-15 15:04:26	\N	2026-11-15 14:57:54	2026-11-15 15:04:26
4	App\\Models\\User	4	talentshare	1e7f51a500b120874adc33142b049e4a12f10e45b2fbc9d8fe62e0535a54ce5e	["*"]	2026-11-15 14:55:28	\N	2026-11-15 14:40:32	2026-11-15 14:55:28
3	App\\Models\\User	3	talentshare	363d8aabc9e984f0351665dd80d58e21c5902b01d8675e5a2bfb7f9cba4777bc	["*"]	2026-11-15 14:38:22	\N	2026-11-15 14:33:40	2026-11-15 14:38:22
20	App\\Models\\User	1	talentshare	b0ebf3132b0a12320bc158183ea8786a7f42046e6c6d6cb93ca1b4296b147f8d	["*"]	2026-11-15 17:06:07	\N	2026-11-15 16:53:23	2026-11-15 17:06:07
28	App\\Models\\User	8	talentshare	f7a6cdeb93fbc472b85823fb260b57cdc52b04090eff0f4a6b782a414bdd3010	["*"]	2026-11-15 22:51:34	\N	2026-11-15 22:36:16	2026-11-15 22:51:34
2	App\\Models\\User	2	talentshare	ceade554403c604299350061d329569f79182d87b6dc476aa3b1620252ef1fe0	["*"]	2026-11-15 14:30:56	\N	2026-11-15 14:27:26	2026-11-15 14:30:56
38	App\\Models\\User	3	talentshare	ebfc25d52afefa68ae6d4924266aafbb97398c740493280d9259c48e05785057	["*"]	2026-11-16 00:39:44	\N	2026-11-16 00:34:58	2026-11-16 00:39:44
9	App\\Models\\User	1	talentshare	faaa116ef923baae6b63d8926bccc3af64af377e5cad57c6aab7ad7c9e55de6d	["*"]	2026-11-15 15:44:08	\N	2026-11-15 15:39:47	2026-11-15 15:44:08
30	App\\Models\\User	2	talentshare	e7a8b2cca3f7747cfb7d5dc1221d3cc277f201d0826a54c3afc1b44b59d8acca	["*"]	2026-11-15 23:36:36	\N	2026-11-15 23:25:35	2026-11-15 23:36:36
1	App\\Models\\User	1	talentshare	10a24079e860f8a4bfcf266332e203c6cd6b316bc5fc32c942ad96b9f2ade828	["*"]	2026-11-15 14:23:35	\N	2026-11-15 14:15:55	2026-11-15 14:23:35
7	App\\Models\\User	1	talentshare	fa7fc3d4f411b7d4392d7050064d906fa6cad5602f66a0a4da2deb541d9f6cca	["*"]	2026-11-15 15:36:33	\N	2026-11-15 15:35:20	2026-11-15 15:36:33
14	App\\Models\\User	4	talentshare	36721f2d95d86611bf0b71b51d0e07bd4f795e28a54f95c7360819701215441a	["*"]	2026-11-15 16:06:29	\N	2026-11-15 16:05:50	2026-11-15 16:06:29
21	App\\Models\\User	2	talentshare	74f9d7a9ab0e59ee9718e35a23779e35d10b5df1a2457649dec81813c2c5f4a4	["*"]	2026-11-15 17:07:18	\N	2026-11-15 17:06:35	2026-11-15 17:07:18
11	App\\Models\\User	3	talentshare	bfc0f54479165945c241d9eb91216c7bee88acda8391f908b8459e468e7f544c	["*"]	2026-11-15 15:48:12	\N	2026-11-15 15:47:12	2026-11-15 15:48:12
19	App\\Models\\User	5	talentshare	b944cec84dfb86f59e8611d24c46d05b301660b746fd8b62fef6c52e20290e0c	["*"]	2026-11-15 17:17:45	\N	2026-11-15 16:51:30	2026-11-15 17:17:45
15	App\\Models\\User	2	talentshare	c8c27803964aed730b3b352ba6d8b38d58b0c4777a768b9d4f6d8f17cf240286	["*"]	2026-11-15 16:12:16	\N	2026-11-15 16:06:54	2026-11-15 16:12:16
33	App\\Models\\User	1	talentshare	5c8f212182bd726e56ad6d4edf8b3e8dce44009bf4aab7cadc3eb9f6bcf86309	["*"]	2026-11-16 00:25:57	\N	2026-11-16 00:23:03	2026-11-16 00:25:57
17	App\\Models\\User	4	talentshare	0fdd20febd1fdf540e4a563d9d263e8a1c3d581bae606f77a0e5fb8dfd437f98	["*"]	2026-11-15 16:20:30	\N	2026-11-15 16:14:14	2026-11-15 16:20:30
12	App\\Models\\User	4	talentshare	97461c09cb326efefebcdaa6f11f0ff3af6c671db587a1e33b5e8c4d43e345c7	["*"]	2026-11-15 16:03:35	\N	2026-11-15 15:48:29	2026-11-15 16:03:35
8	App\\Models\\User	6	talentshare	e5a8b66ed0b3ef2580cb682097c7b41f28d5b43da986477beaa5581f0a497d4e	["*"]	2026-11-15 15:39:27	\N	2026-11-15 15:37:43	2026-11-15 15:39:27
13	App\\Models\\User	2	talentshare	a930ed3e0adcdbebe821b89eb841dd06971c198f25ca3cc27365c53150097d3f	["*"]	2026-11-15 16:05:36	\N	2026-11-15 16:04:14	2026-11-15 16:05:36
10	App\\Models\\User	2	talentshare	7c70311f12af377db15d67d458e23f2a0c5488b139a7abd98049ccc318d5a875	["*"]	2026-11-15 15:46:55	\N	2026-11-15 15:44:34	2026-11-15 15:46:55
25	App\\Models\\User	7	talentshare	f3903963129b193636b42b5d5a4eb8e1144fa63b37708c03eeada4014d39b95d	["*"]	2026-11-15 22:31:13	\N	2026-11-15 22:28:27	2026-11-15 22:31:13
18	App\\Models\\User	4	talentshare	5fcadf12b61aa19234df34cb05d5290e34befdd626e8f0542e05d6d0e2bd1190	["*"]	2026-11-15 16:51:14	\N	2026-11-15 16:20:40	2026-11-15 16:51:14
31	App\\Models\\User	9	talentshare	759316adc000128a900643fb636598130a4f91d928ae17e19abbcc30e934cc66	["*"]	2026-11-15 23:37:55	\N	2026-11-15 23:37:49	2026-11-15 23:37:55
24	App\\Models\\User	5	talentshare	d531c4fe661052c118578a49bcda3dc2da063fbfa9c70f809db3cad19c3f4cb2	["*"]	2026-11-15 22:11:03	\N	2026-11-15 17:50:18	2026-11-15 22:11:03
16	App\\Models\\User	2	talentshare	f5860e46cb83db151df0d6df91106b471d404222b423f1f44e94f4eadaac641b	["*"]	2026-11-15 16:53:06	\N	2026-11-15 16:14:11	2026-11-15 16:53:06
23	App\\Models\\User	6	talentshare	986b048f4389a5eeab200dba921b854e1d373da70e6d0e21108b43f4955fbef1	["*"]	2026-11-15 17:48:47	\N	2026-11-15 17:17:56	2026-11-15 17:48:47
32	App\\Models\\User	2	talentshare	3c69f4bffeab7ec94b39fa62a389721a88ad8dbdeea5876a524a1f4c4a0d8caa	["*"]	2026-11-16 00:22:36	\N	2026-11-15 23:38:13	2026-11-16 00:22:36
36	App\\Models\\User	1	talentshare	556a3146db1805cb2465916833cb8a5e90cd94a7f5e924458bf232f24de4a7af	["*"]	2026-11-16 00:33:02	\N	2026-11-16 00:28:42	2026-11-16 00:33:02
26	App\\Models\\User	7	talentshare	b622ea6d2b92e3f5ef5d39efdfd3a9c8106f54012a07e66bc7ab80adab2ec626	["*"]	2026-11-15 22:33:29	\N	2026-11-15 22:31:46	2026-11-15 22:33:29
27	App\\Models\\User	7	talentshare	9e866114954adfe0dce153a5828d96a1f991011b578dbb2ee4b9f822178672b3	["*"]	2026-11-15 22:37:35	\N	2026-11-15 22:34:29	2026-11-15 22:37:35
22	App\\Models\\User	1	talentshare	0fd4a5d3c9a00d2e92d7793600c935d6b433a280bcf4c7c493e61e5a0838f56a	["*"]	2026-11-15 23:24:54	\N	2026-11-15 17:07:57	2026-11-15 23:24:54
37	App\\Models\\User	2	talentshare	736a02e4465d3211f638c022ad16c4b25542abf920144b6797311b4c2d4ad9b9	["*"]	2026-11-16 00:34:43	\N	2026-11-16 00:33:36	2026-11-16 00:34:43
34	App\\Models\\User	2	talentshare	9631bc71e7b22c8a911f481f8cebcae1f5cc817996709f63400aca5ac2292274	["*"]	2026-11-16 00:27:17	\N	2026-11-16 00:26:18	2026-11-16 00:27:17
35	App\\Models\\User	9	talentshare	d47cbeeb36cd7e5d75af250510ad952c5b61181c2c738c4f258c54fd40df50be	["*"]	2026-11-16 00:28:14	\N	2026-11-16 00:27:47	2026-11-16 00:28:14
39	App\\Models\\User	2	talentshare	a84a6094931e8a2ad2bf3494290e66cd01fb1220a21e47d4fd41eb96d2b28ce0	["*"]	2026-11-16 08:33:35	\N	2026-11-16 00:40:07	2026-11-16 08:33:35
40	App\\Models\\User	1	talentshare	59578e8268ce2c00146c16e5141ee37895223950a731e441658552b99aa7db2d	["*"]	2026-11-16 08:45:58	\N	2026-11-16 08:33:58	2026-11-16 08:45:58
29	App\\Models\\User	5	talentshare	b9eedcdf50928b1dd27fee9b069aa7d1ae7da68a87c8c2581e516b3bfab65538	["*"]	2026-11-16 08:54:08	\N	2026-11-15 22:51:52	2026-11-16 08:54:08
43	App\\Models\\User	3	talentshare	6207382047919632331416c29daa3ef2cd64b05d7a62d817fd13073fbdeab02d	["*"]	2026-11-16 15:49:12	\N	2026-11-16 08:56:14	2026-11-16 15:49:12
42	App\\Models\\User	1	talentshare	e6afa835deb62e17cdfc668367c301be2d152024fde5a20acc111a02a83abfa5	["*"]	2026-11-16 08:55:50	\N	2026-11-16 08:54:25	2026-11-16 08:55:50
41	App\\Models\\User	2	talentshare	3b6a80ff091e20d88a661959312e584f3dcddd9eaee4a60eac02c48a7c0b2bce	["*"]	2026-11-16 15:41:26	\N	2026-11-16 08:46:16	2026-11-16 15:41:26
57	App\\Models\\User	7	talentshare	e509bf1eb116d7a0f6cd9067fe51a40bd92d58ab3113a4ee3378d1e1758d7cdd	["*"]	2026-11-16 23:03:58	\N	2026-11-16 23:03:51	2026-11-16 23:03:58
66	App\\Models\\User	7	talentshare	9195d009262b10b55040f580e8ae820882e5793367bbc04affec4b9816b90465	["*"]	2026-11-17 09:54:29	\N	2026-11-17 09:50:35	2026-11-17 09:54:29
44	App\\Models\\User	10	talentshare	d8edd9b03fe480ff697b1a13ac7a0f3235a029d9f74780061e6ce3eb56f21a39	["*"]	2026-11-16 15:48:49	\N	2026-11-16 15:42:25	2026-11-16 15:48:49
48	App\\Models\\User	9	talentshare	adf6072437860e7b341672892ffc0ee2c17c137e987adba421434ad8804164d3	["*"]	2026-11-16 16:04:11	\N	2026-11-16 16:03:54	2026-11-16 16:04:11
45	App\\Models\\User	10	talentshare	fb1e201fb1b9f67f4d3f45dee7ab25b7dccad81c948f3b06999fa234bad5169d	["*"]	2026-11-16 15:50:41	\N	2026-11-16 15:50:38	2026-11-16 15:50:41
51	App\\Models\\User	10	talentshare	5da10fa797b0fa0ebddf9a248b3df35b8d3f8543770d72b9dd9828190bb8e72a	["*"]	2026-11-16 21:11:17	\N	2026-11-16 21:06:59	2026-11-16 21:11:17
68	App\\Models\\User	3	talentshare	da1b99f8a90d418548dadef3b3b357d81f50441991fc375234bc52648f683912	["*"]	2026-11-18 09:19:16	\N	2026-11-17 09:54:51	2026-11-18 09:19:16
50	App\\Models\\User	9	talentshare	3358cfd9fb18ea8be6196d9961065f2b78a37ac0ddd4df713adc41f786c1a0a9	["*"]	2026-11-16 21:53:30	\N	2026-11-16 16:06:13	2026-11-16 21:53:30
53	App\\Models\\User	10	talentshare	3225449a9fd2eb04bc955f33afce22677c48c98afd27f863de5e8c77244c6685	["*"]	2026-11-16 22:53:53	\N	2026-11-16 22:50:35	2026-11-16 22:53:53
49	App\\Models\\User	3	talentshare	e2cdd23af3538ff76d18564ae36f7e9d145aa093cb694b44da213c5a14603f3d	["*"]	2026-11-16 16:05:57	\N	2026-11-16 16:05:16	2026-11-16 16:05:57
65	App\\Models\\User	9	talentshare	4bec4f8e68c0884a8866dc5e7fa80cdbba511116d92ee59ae107b58026c6d332	["*"]	2026-11-17 09:51:22	\N	2026-11-17 09:49:10	2026-11-17 09:51:22
77	App\\Models\\User	16	talentshare	85d4d6d1fb6bab9a9f1ba247ff75408c798bfb742f58e2d8944a7cdc2c2921f4	["*"]	2026-11-20 10:53:22	\N	2026-11-20 08:02:44	2026-11-20 10:53:22
64	App\\Models\\User	6	talentshare	0ab863a0fe2fb6ad8af1e91038ddf4ff263382fff98bf97b722d0bdfcf58c563	["*"]	2026-11-17 09:43:56	\N	2026-11-17 09:43:14	2026-11-17 09:43:56
47	App\\Models\\User	3	talentshare	b87ac1501885d23e1c74a368569dc67111cc71115517140dcb915477eb10e697	["*"]	2026-11-16 16:03:37	\N	2026-11-16 15:52:58	2026-11-16 16:03:37
46	App\\Models\\User	2	talentshare	2c6ed2a9b6ba873e0bf1d7cb9d9c8653ea0e9f43a0922669affecca631f4ffca	["*"]	2026-11-16 21:06:28	\N	2026-11-16 15:52:35	2026-11-16 21:06:28
70	App\\Models\\User	13	talentshare	c1136bf3f30a43b831c46e56cf72eaecd228abf23727813b8e1f169168e0c113	["*"]	2026-11-18 15:05:06	\N	2026-11-17 21:27:34	2026-11-18 15:05:06
69	App\\Models\\User	12	talentshare	b213f3cbd90e74bc9c395d41ac5e4d0722a7858a9b11d577fe8dee498be27494	["*"]	2026-11-17 15:15:25	\N	2026-11-17 10:29:33	2026-11-17 15:15:25
55	App\\Models\\User	6	talentshare	bbe8ec7da0d930558f276dc87e8fcf7e667bfe751e0f18f80095316bf9589f42	["*"]	2026-11-16 22:59:41	\N	2026-11-16 22:54:16	2026-11-16 22:59:41
52	App\\Models\\User	10	talentshare	a62d06fb85f1da505083bb0900014c00d84fb1fe8b7697d57155b670b7d0b6dd	["*"]	2026-11-16 21:47:21	\N	2026-11-16 21:11:30	2026-11-16 21:47:21
56	App\\Models\\User	7	talentshare	a3263f2286bf4056d2c18e436dafbf85864fa63b84c791fa2678001617f20b12	["*"]	\N	\N	2026-11-16 22:59:59	2026-11-16 22:59:59
59	App\\Models\\User	7	talentshare	822ba9d11fcc744dabd0e10c11ed26faf2badbc21d5c60807eec5c53e2c7260d	["*"]	2026-11-16 23:05:15	\N	2026-11-16 23:05:08	2026-11-16 23:05:15
54	App\\Models\\User	6	talentshare	2521963473eaebb946a9c3bb0e65ca879e941fac5ff14d716a33a4f6efcee606	["*"]	2026-11-16 22:53:01	\N	2026-11-16 22:52:55	2026-11-16 22:53:01
74	App\\Models\\User	13	talentshare	e0165f81c20ff96e648488a1efd569e692f632611431398c0796cfc8ae4bb92f	["*"]	2026-11-20 10:53:22	\N	2026-11-18 15:09:12	2026-11-20 10:53:22
75	App\\Models\\User	2	talentshare	9e4939bde881ce6ad64543a67535504f3c59021147a27b8b44cca397da89ce58	["*"]	2026-11-20 10:53:23	\N	2026-11-19 11:14:31	2026-11-20 10:53:23
58	App\\Models\\User	7	talentshare	bd0c913ec3bdfe0cbf60603193ac94d0d87345696b2f9d83285f4acaed888598	["*"]	2026-11-16 23:18:18	\N	2026-11-16 23:04:03	2026-11-16 23:18:18
60	App\\Models\\User	6	talentshare	cd2c333b587f49b9327daba58928cd46957a685389b895eff19d3775362baf60	["*"]	\N	\N	2026-11-17 09:24:44	2026-11-17 09:24:44
61	App\\Models\\User	6	talentshare	a021c9adf2bc369daf2a9010d8b554c4285d6c39afb55207f9306a565cbdd902	["*"]	\N	\N	2026-11-17 09:25:07	2026-11-17 09:25:07
62	App\\Models\\User	6	talentshare	4f9121672f29f585784a05ed0f13f67a75d1a7ef88afb6f58b7b1941e53550a1	["*"]	\N	\N	2026-11-17 09:28:42	2026-11-17 09:28:42
63	App\\Models\\User	6	talentshare	050afdb3e6e5baddd4e1f6f39af748cbd6b7d4548bac0684a87c67726f4df934	["*"]	\N	\N	2026-11-17 09:41:03	2026-11-17 09:41:03
71	App\\Models\\User	4	talentshare	b0f58d087ee15c09bbf0d8fa41008393a6a9914d7b3c0455c5c89015238e155f	["*"]	2026-11-19 11:14:00	\N	2026-11-18 13:48:10	2026-11-19 11:14:00
72	App\\Models\\User	13	talentshare	7ae53b8faa8477404a4bf8c4c9506fac29b828637e2d19b8af381ba5622eb028	["*"]	2026-11-18 15:07:51	\N	2026-11-18 15:05:59	2026-11-18 15:07:51
73	App\\Models\\User	15	talentshare	5b1baeb7ca72d3f19a723df60c37b8522fb554b14b8e9c78070449ceea73e485	["*"]	2026-11-18 15:08:42	\N	2026-11-18 15:08:15	2026-11-18 15:08:42
76	App\\Models\\User	8	talentshare	9db79e346cd0b473d0be65a70d94d101dcbc910e9b3b181120b5b37856de7ea3	["*"]	2026-11-20 08:01:53	\N	2026-11-20 08:01:30	2026-11-20 08:01:53
\.


--
-- Data for Name: portfolio_projects; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.portfolio_projects (id, portfolio_id, title, description, project_url, cover_image_path, "position", created_at, updated_at, start_date, end_date, technologies, project_type) FROM stdin;
1	1	Plateforme de mise en relation de talents	Conception et développement d'une application web interactive permettant de connecter des talents (étudiants, professionnels) avec des entreprises. Gestion dynamique des profils, des offres de collaboration et de l'expérience utilisateur.	https://github.com/votre-compte/talentshare-projet	\N	0	2026-11-15 14:46:10	2026-11-15 14:46:10	\N	\N	["React","Laravel","MySQL","Bootstrap"]	personal
2	2	Universitaire	Conception et mise en place d'une application de bureau et web pour suivre les entrées/sorties de marchandises et éditer des factures automatiques.	https://github.com/votre-compte/gestion-stock-app	\N	0	2026-11-15 15:02:20	2026-11-15 15:02:20	\N	\N	["Java","JavaFX","MySQL","Scene Builder"]	professional
\.


--
-- Data for Name: portfolios; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.portfolios (id, professional_profile_id, public_slug, title, summary, visibility, created_at, updated_at, theme, accent_color) FROM stdin;
2	5	diary-rasoanaivo-wunhPk	Mon portfolio	Portfolio de Diary Rasoanaivo	public	2026-11-15 14:58:24	2026-11-15 14:58:24	minimal	#6EE7C8
3	6	marc-andriamanantsoa-mOX9XS	Mon portfolio	Portfolio de Marc Andriamanantsoa	public	2026-11-15 15:06:48	2026-11-15 15:06:48	minimal	#6EE7C8
1	4	lucas-rakoto-UmxE2u	Mon portfolio	Portfolio de Lucas Rakoto	public	2026-11-15 14:40:54	2026-11-15 16:01:12	vibrant	#6EE7C8
4	7	lovaniaina-candy-aYptcu	Mon portfolio	Portfolio de Lovaniaina Candy	public	2026-11-15 22:30:42	2026-11-15 22:30:42	minimal	#6EE7C8
5	8	miariniaina-anthony-naivoson-rakotondrasoa-eIHK0q	Mon portfolio	Portfolio de Miariniaina Anthony Naivoson Rakotondrasoa	public	2026-11-15 22:37:45	2026-11-15 22:38:34	corporate	#6EE7C8
6	16	nyavo-ramanandriantsoa-8BqZtk	Mon portfolio	Portfolio de Nyavo Ramanandriantsoa	public	2026-11-20 08:03:15	2026-11-20 08:03:15	minimal	#6EE7C8
\.


--
-- Data for Name: professional_profiles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.professional_profiles (id, user_id, profile_type, headline, bio, visibility, country, city, portfolio_url, cv_path, is_verified, created_at, updated_at, avatar_path, linkedin_url, github_url, behance_url, university, field_of_study, study_level, is_young_talent, looking_for_opportunity, cover_path) FROM stdin;
1	1	employee	Apple	\N	network	\N	\N	\N	\N	f	2026-11-15 14:15:55	2026-11-15 14:15:55	\N	\N	\N	\N	\N	\N	\N	f	f	\N
2	2	employee	TotalEnergies	\N	network	\N	\N	\N	\N	f	2026-11-15 14:27:26	2026-11-15 14:27:26	\N	\N	\N	\N	\N	\N	\N	f	f	\N
3	3	employee	Air France-KLM	\N	network	\N	\N	\N	\N	f	2026-11-15 14:33:40	2026-11-15 14:33:40	\N	\N	\N	\N	\N	\N	\N	f	f	\N
4	4	employee	Lucas Rakoto	\N	public	\N	\N	\N	\N	f	2026-11-15 14:40:32	2026-11-15 14:53:51	avatars/ptioPJfkRNxvuPnlKsm5ROzFthWHAbsE0ffwDfvr.jpg	\N	\N	\N	\N	\N	\N	f	f	\N
5	5	employee	Diary Rasoanaivo	\N	network	\N	\N	\N	\N	f	2026-11-15 14:57:54	2026-11-15 15:04:12	avatars/DXSHC2HKyJemKeneRrwajDeIC7RF55xlWSWZVN3U.jpg	\N	\N	\N	\N	\N	\N	f	f	\N
6	6	employee	Marc Andriamanantsoa	\N	network	\N	\N	\N	\N	f	2026-11-15 15:06:31	2026-11-15 15:39:21	avatars/TWILaNYZvW5h32ADWl0yaYs5wkomdbEt9fBzx3R2.png	\N	\N	\N	\N	\N	\N	f	f	\N
7	7	employee	Lovaniaina Candy	\N	network	\N	\N	\N	\N	f	2026-11-15 22:28:27	2026-11-15 22:37:09	avatars/drCSgTpahbV8uXtgJy6dpZKsc2AZMXmfoLj7GhAx.png	\N	\N	\N	\N	\N	\N	f	f	\N
8	8	employee	Miariniaina Anthony Naivoson Rakotondrasoa	\N	network	\N	\N	\N	\N	f	2026-11-15 22:36:16	2026-11-15 22:37:56	avatars/QSmAVvQ3fvvanWO5gqtTrKvRa7JRg5kgoHjVxd93.png	\N	\N	\N	\N	\N	\N	f	f	\N
9	9	employee	RAKOTOARIMANANA Harena Mariella	\N	network	\N	\N	\N	\N	f	2026-11-15 23:37:49	2026-11-16 00:27:53	employees/photos/x3rDXJDijLJmshNqp0HZ18InPcT5s267GGJLPklH.png	\N	\N	\N	\N	\N	\N	f	f	\N
10	10	employee	Ecole Nationale de l'Informatique	\N	network	\N	\N	\N	\N	f	2026-11-16 15:42:25	2026-11-16 15:42:25	\N	\N	\N	\N	\N	\N	\N	f	f	\N
11	11	employee	test	\N	network	\N	\N	\N	\N	f	2026-11-17 09:52:09	2026-11-17 09:52:09	\N	\N	\N	\N	\N	\N	\N	f	f	\N
12	12	employee	EMIT fianarantsoa	\N	network	\N	\N	\N	\N	f	2026-11-17 10:29:33	2026-11-17 10:29:33	\N	\N	\N	\N	\N	\N	\N	f	f	\N
13	13	employee	Ecole Nationale de l'Informatique	\N	network	\N	\N	\N	\N	f	2026-11-17 21:27:34	2026-11-17 21:27:34	\N	\N	\N	\N	\N	\N	\N	f	f	\N
14	14	employee	Clémént RAZAKARIVONY	\N	network	\N	\N	\N	\N	f	2026-11-18 15:04:33	2026-11-18 15:04:33	\N	\N	\N	\N	\N	\N	\N	f	f	\N
15	15	employee	Ravaka RAJOROSON Manouella	\N	network	\N	\N	\N	\N	f	2026-11-18 15:07:24	2026-11-18 15:07:24	\N	\N	\N	\N	\N	\N	\N	f	f	\N
16	16	employee	Nyavo Ramanandriantsoa	\N	network	\N	\N	\N	\N	f	2026-11-20 08:02:44	2026-11-20 08:02:44	\N	\N	\N	\N	\N	\N	\N	f	f	\N
\.


--
-- Data for Name: profile_skills; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.profile_skills (id, professional_profile_id, skill_id, level, years_experience, created_at, updated_at, notes, is_featured) FROM stdin;
\.


--
-- Data for Name: proposals; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.proposals (id, resource_request_id, professional_profile_id, proposed_by_company_id, message, match_score, status, sent_at, viewed_at, responded_at, created_at, updated_at, resource_offer_id, to_company_id, description, conditions, start_at, end_at, workload_percent, remote, expires_at, cancelled_at, job_offer_id, contract_kind, interview_status, interview_at, interview_location, interview_notes, interview_validated_at, interview_mode, interview_link) FROM stdin;
1	1	8	\N	je suis interessée par votre poste	15	accepted	2026-11-15 22:39:42	2026-11-15 22:45:37	2026-11-15 22:49:32	2026-11-15 22:39:42	2026-11-15 22:49:32	\N	1	\N	\N	\N	\N	\N	f	2026-12-15	\N	\N	fixed_term	validated	2026-11-20 19:50:00	Visioconférence	\N	2026-11-15 22:49:32	visio	http://192.168.1.2:5173/interview/TalentShare-Entretien-miariniaina-anthony-naivoson-rakotondrasoa-renfort-developpeur-web-full-stack-react-laravel-1-0iarna?name=Miariniaina+Anthony+Naivoson+Rakotondrasoa&email=miariniainaanthony2713%40gmail.com
2	1	5	\N	je suis interessée par votre poste si encore dispo	15	accepted	2026-11-15 23:02:07	2026-11-15 23:03:54	2026-11-15 23:06:09	2026-11-15 23:02:07	2026-11-15 23:06:09	\N	1	\N	\N	\N	\N	\N	f	2026-12-15	\N	\N	fixed_term	validated	2026-11-19 10:35:00	Ambohimanambola Madagascar	\N	2026-11-15 23:06:09	onsite	\N
3	\N	6	2	je sera ravie de connaitre votre décision Bonjour, nous avons découvert votre profil et pensons qu'il correspond à un besoin précis de notre équipe. Notre entreprise souhaite vous accueillir pour renforcer un projet en cours.	\N	draft	\N	\N	\N	2026-11-15 23:35:47	2026-11-15 23:35:47	1	1	Nous recherchons exactement ce genre de profil pour renfort de notre equipe\nLivrables attendus : Esthetique	\N	2026-11-20	2027-05-19	100	t	2026-12-20	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
4	\N	9	1	HAHAHAHA JSP EFT DE CE Bonjour, nous avons découvert votre profil et pensons qu'il correspond à un besoin précis de notre équipe. Notre entreprise souhaite vous accueillir pour renforcer un projet en cours.	\N	accepted	2026-11-16 00:25:41	2026-11-16 00:26:50	2026-11-16 00:27:09	2026-11-16 00:25:40	2026-11-16 00:27:09	2	2	INTERSESS\nÉquipe d'accueil :\nLivrables attendus :	\N	2026-11-20	2027-05-19	100	f	2026-12-18	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
5	\N	9	3	Bonjour, nous avons découvert votre profil et pensons qu'il correspond à un besoin précis de notre équipe. Notre entreprise souhaite vous accueillir pour renforcer un projet en cours.	\N	accepted	2026-11-16 16:01:46	2026-11-16 16:02:19	2026-11-16 16:03:04	2026-11-16 16:01:46	2026-11-16 16:03:04	2	2	jsp encore de quel beoin je parle	\N	2026-11-20	2027-05-19	100	t	2026-12-20	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
\.


--
-- Data for Name: ratings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ratings (id, mission_id, rated_by, rater_role, skills_score, quality_score, communication_score, punctuality_score, collaboration_score, comment, created_at, updated_at) FROM stdin;
1	3	1	company	3	1	1	3	2	Dommage	2026-11-15 23:00:31	2026-11-15 23:00:31
2	3	5	talent	5	1	1	1	1	\N	2026-11-15 23:01:05	2026-11-15 23:01:05
\.


--
-- Data for Name: resource_offer_skill; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.resource_offer_skill (resource_offer_id, skill_id, level) FROM stdin;
1	2	advanced
1	3	beginner
1	4	advanced
2	5	advanced
\.


--
-- Data for Name: resource_offer_waitlists; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.resource_offer_waitlists (id, resource_offer_id, company_id, user_id, status, message, desired_start_at, notified_at, created_at, updated_at) FROM stdin;
1	2	3	3	converted	\N	\N	2026-11-16 08:55:22	2026-11-16 00:39:32	2026-11-16 16:03:04
\.


--
-- Data for Name: resource_offers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.resource_offers (id, company_id, professional_profile_id, title, description, mission_type, start_at, end_at, workload_percent, remote, country, city, visibility, status, created_at, updated_at, conditions, daily_rate, hourly_rate, workload_unit, workload_value, location_type, location_city, deleted_at, published_at, views_count) FROM stdin;
1	1	6	Spécialiste (H/F) — Apple Store disponible pour 6 mois	Marc Andriamanantsoa (Spécialiste (H/F) — Apple Store) est disponible pour une mission au sein d'une autre entreprise, avec l'accord de Apple.\n\nCompétences clés : Bonne maitrise de Excel, Expert dans le domaine métier, Analyse des donnes.\n\nDisponibilité : du 20 nov. 2026 au 19 mai 2027 (6 mois), à raison de 100 % de son temps.\n\nLieu : en mode hybride à Antananarivo.\n\nÀ la fin de la mission, le salarié retourne dans son entreprise d'origine.	staffing	2026-11-20	2027-05-19	100	t	Madagascar	\N	public	published	2026-11-15 23:20:43	2026-11-15 23:29:52	Matériel fourni par le client\nDéplacements à la charge du client\nRetour anticipé possible	5000	\N	percentage	100	hybrid	Antananarivo	\N	\N	2
2	2	9	Responsable Marketing disponible pour 6 mois	RAKOTOARIMANANA Harena Mariella (Responsable Marketing) est disponible pour une mission au sein d'une autre entreprise, avec l'accord de TotalEnergies.\n\nCompétences clés : Bonne compétence anglais.\n\nDisponibilité : du 20 nov. 2026 au 19 mai 2027 (6 mois), à raison de 100 % de son temps.\n\nLieu : en mode hybride à Antananarivo.\n\nÀ la fin de la mission, le salarié retourne dans son entreprise d'origine.	staffing	2026-11-20	2027-05-19	100	t	Madagascar	\N	public	published	2026-11-16 00:22:24	2026-11-16 16:01:12	Durée minimale d'un mois\nMatériel fourni par le client	10000	\N	percentage	100	hybrid	Antananarivo	\N	\N	3
\.


--
-- Data for Name: resource_request_comments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.resource_request_comments (id, resource_request_id, user_id, content, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: resource_request_likes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.resource_request_likes (id, resource_request_id, user_id, created_at, updated_at) FROM stdin;
6	1	5	2026-11-15 22:09:47	2026-11-15 22:09:47
7	1	8	2026-11-15 22:42:46	2026-11-15 22:42:46
8	1	1	2026-11-15 22:43:28	2026-11-15 22:43:28
\.


--
-- Data for Name: resource_request_skill; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.resource_request_skill (id, resource_request_id, skill_id, min_level, created_at, updated_at) FROM stdin;
1	1	1	intermediate	2026-11-15 17:40:05	2026-11-15 17:40:05
\.


--
-- Data for Name: resource_request_views; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.resource_request_views (id, resource_request_id, user_id, created_at, updated_at) FROM stdin;
1	1	6	2026-11-15 17:48:34	2026-11-15 17:48:34
2	1	5	2026-11-15 17:50:42	2026-11-15 17:50:42
3	1	8	2026-11-15 22:38:51	2026-11-15 22:38:51
\.


--
-- Data for Name: resource_requests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.resource_requests (id, company_id, created_by, title, description, start_at, end_at, workload_percent, remote, country, city, status, expires_at, created_at, updated_at, budget_min, budget_max, positions_count, urgency, tags, views_count, proposals_count, closed_reason, closed_at, author_type, shares_count, contract_type, mission_type) FROM stdin;
1	1	1	Renfort Développeur Web Full-Stack (React / Laravel)	Nous recherchons un développeur web full-stack pour renforcer notre équipe produit sur une mission de 3 mois. Vous interviendrez sur la conception de nouvelles fonctionnalités front-end (React, Tailwind CSS), l'optimisation de nos API REST sous Laravel et la maintenance de la base de données MySQL. Une bonne maîtrise de Git et une expérience en environnement Agile sont souhaitées. Démarrage immédiat en télétravail ou hybride.	2026-11-20	2027-11-20	60	f	Madagascar	Antananarivo	filled	2026-11-17	2026-11-15 17:40:05	2026-11-15 23:06:09	\N	\N	2	normal	[]	3	0	\N	\N	company	0	\N	mission
\.


--
-- Data for Name: saved_searches; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.saved_searches (id, user_id, company_id, name, criteria, notify_on_match, last_run_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sessions (id, user_id, ip_address, user_agent, payload, last_activity) FROM stdin;
\.


--
-- Data for Name: skill_aliases; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.skill_aliases (id, skill_id, alias, alias_slug, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: skill_categories; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.skill_categories (id, name, slug, parent_id, created_at, updated_at, icon, "position", description) FROM stdin;
1	Général	general	\N	2026-11-15 23:20:43	2026-11-15 23:20:43	\N	0	\N
\.


--
-- Data for Name: skills; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.skills (id, skill_category_id, name, slug, created_at, updated_at, description, "position") FROM stdin;
1	\N	React, Laravel, PHP, JavaScript, MySQL	react-laravel-php-javascript-mysql	2026-11-15 17:40:05	2026-11-15 17:40:05	\N	100
2	1	Bonne maitrise de Excel	bonne-maitrise-de-excel	2026-11-15 23:20:43	2026-11-15 23:20:43	\N	0
3	1	Expert dans le domaine métier	expert-dans-le-domaine-metier	2026-11-15 23:20:43	2026-11-15 23:20:43	\N	0
4	1	Analyse des donnes	analyse-des-donnes	2026-11-15 23:20:43	2026-11-15 23:20:43	\N	0
5	1	Bonne compétence anglais	bonne-competence-anglais	2026-11-16 00:22:24	2026-11-16 00:22:24	\N	0
\.


--
-- Data for Name: universities; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.universities (id, owner_user_id, name, slug, description, country, city, address, latitude, longitude, website, logo_path, is_verified, created_at, updated_at, user_id, type, region, phone, contact_email, founded_year, accreditation, size, sector, campus) FROM stdin;
6	10	ENI	eni	L'École Nationale d'Informatique (ENI) de Fianarantsoa est un établissement public d'enseignement supérieur rattaché à l'Université de Fianarantsoa, reconnu comme la pépinière des élites informaticiennes à Madagascar. Fondée en 1983, l'ENI forme des techniciens supérieurs, des ingénieurs et des chercheurs de haut niveau dans les domaines du génie logiciel, des bases de données, des réseaux, des systèmes d'information et de l'intelligence artificielle. Grâce à une pédagogie orientée vers la pratique, les projets réels et les partenariats étroits avec les entreprises numériques nationales et internationales, ses diplômés affichent un excellent taux d'insertion professionnelle.	\N	antandolo	FIANARANTSOA	\N	\N	\N	\N	f	2026-11-16 21:10:41	2026-11-16 21:10:41	10	public	Tanambao	\N	\N	\N	\N	\N	\N	\N
7	12	EMIT	emit	L'École de Management et d'Innovation Technologique (EMIT) est un établissement rattaché à l'Université de Fianarantsoa, spécialisé dans la double compétence entre le management, la communication et les technologies numériques. Sa mission est de former des cadres polyvalents, des développeurs et des gestionnaires capables d'accompagner la transformation digitale des organisations. Alliant enseignements théoriques, gestion de projets et stages en entreprise, l'EMIT prépare directement ses étudiants aux réalités du marché de l'emploi et à l'entrepreneuriat.	\N	Fianarantsoa	Andrainjato	\N	\N	https://emit.mg	\N	f	2026-11-17 14:13:21	2026-11-17 14:13:21	12	public	Haute Matsiatra	+261 34 55 222 11	\N	\N	\N	\N	\N	\N
10	13	Ecole Nationale de l'Informatique	ecole-nationale-de-linformatique	L'École Nationale d'Informatique (ENI) de Fianarantsoa est un établissement public d'enseignement supérieur rattaché à l'Université de Fianarantsoa, reconnu comme la pépinière des élites informaticiennes à Madagascar. Fondée en 1983, l'ENI forme des techniciens supérieurs, des ingénieurs et des chercheurs de haut niveau dans les domaines du génie logiciel, des bases de données, des réseaux, des systèmes d'information et de l'intelligence artificielle. Grâce à une pédagogie orientée vers la pratique, les projets réels et les partenariats étroits avec les entreprises numériques nationales et internationales, ses diplômés affichent un excellent taux d'insertion professionnelle.	Madagascar	Fianrantsoa	Tanambao	\N	\N	\N	universities/logos/1v2UET4Ixx77dnkf2SvZwCB2dhKNYnsysnIeJcHo.png	f	2026-11-18 10:08:58	2026-11-18 10:08:59	13	public	Haute matsiatra	\N	\N	1980	Habilité par MESURPRES	500_2000	Informtique	\N
\.


--
-- Data for Name: university_conventions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_conventions (id, university_id, student_id, company_id, job_offer_id, mission_id, title, type, status, start_date, end_date, academic_tutor, company_tutor, document_path, notes, created_by, created_at, updated_at) FROM stdin;
1	10	2	2	\N	\N	1 étudiant en Génie logiciel et base de données (L3), mission de 2 mois	other	draft	2026-12-30	2027-03-02	\N	\N	\N	Générée automatiquement depuis la ressource « 1 étudiant en Génie logiciel et base de données (L3), mission de 2 mois ».	13	2026-11-20 08:32:11	2026-11-20 08:32:11
\.


--
-- Data for Name: university_departments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_departments (id, university_id, name, code, head_name, description, created_at, updated_at) FROM stdin;
1	10	Section DEVOPS	\N	MR RATOVOLALAINA Hajason	\N	2026-11-18 14:53:35	2026-11-18 14:53:35
2	10	Intelligence Artificielle	\N	Mdm Sitraka RAKOTOSON	\N	2026-11-18 15:03:09	2026-11-18 15:03:33
\.


--
-- Data for Name: university_members; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_members (id, university_id, user_id, name, email, role, status, created_at, updated_at) FROM stdin;
1	10	14	Clémént RAZAKARIVONY	cléement72@gmail.com	teacher	revoked	2026-11-18 15:04:34	2026-11-18 15:06:27
2	10	15	Ravaka RAJOROSON Manouella	ravakahanta@gmail.com	internship_office	active	2026-11-18 15:07:25	2026-11-18 15:07:25
\.


--
-- Data for Name: university_opportunities; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_opportunities (id, university_id, company_id, job_offer_id, program_id, title, type, description, deadline, status, created_by, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: university_partnerships; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_partnerships (id, university_id, company_id, status, initiated_by, message, notes, started_at, ended_at, created_at, updated_at) FROM stdin;
1	10	2	active	company	\N	\N	2026-11-20 08:32:11	\N	2026-11-20 08:32:11	2026-11-20 08:32:11
\.


--
-- Data for Name: university_programs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_programs (id, university_id, department_id, name, level, duration_years, description, skills, created_at, updated_at) FROM stdin;
1	10	1	Informatique générale	licence	3	\N	[]	2026-11-18 14:45:04	2026-11-18 15:02:35
2	10	2	Génie logiciel et base de données	master	4	Etude supérieur pour l'obtention  du diplome d'ingénieur en Informatique	[]	2026-11-18 14:52:58	2026-11-18 15:03:10
\.


--
-- Data for Name: university_resource_interests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_resource_interests (id, offer_id, company_id, message, start_date, status, responded_at, created_at, updated_at) FROM stdin;
1	3	2	test	2026-11-25	pending	\N	2026-11-19 11:45:36	2026-11-19 11:45:36
2	4	2	Nous sommes intéréssés par ce profil de jeune talent,veuillez répondre au plus vite	2026-12-30	accepted	2026-11-20 08:32:11	2026-11-20 08:25:59	2026-11-20 08:32:11
\.


--
-- Data for Name: university_resource_offer_students; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_resource_offer_students (id, offer_id, student_id, created_at, updated_at) FROM stdin;
1	3	1	\N	\N
2	4	2	\N	\N
\.


--
-- Data for Name: university_resource_offers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_resource_offers (id, university_id, title, type, description, skills, available_from, duration_months, deadline, target_company_id, resource_request_id, status, created_by, created_at, updated_at) FROM stdin;
3	10	1 étudiant en Informatique générale (L3), stage de 3 mois	stage	1 étudiant est proposé aux entreprises : Informatique générale (L3). Disponible à partir du 30 décembre 2026 pour un stage de 3 mois. Son portfolio est joint à cette proposition. Tous les profils ont été vérifiés par l'établissement.	["Laravel","react native","php"]	2026-12-30	3	2026-11-30	\N	\N	published	13	2026-11-18 16:07:11	2026-11-18 16:07:11
2	10	1 étudiant en Informatique générale (L3), stage de 3 mois	stage	1 étudiant est proposé aux entreprises : Informatique générale (L3). Disponible à partir du 30 décembre 2026 pour un stage de 3 mois. Son portfolio est joint à cette proposition. Tous les profils ont été vérifiés par l'établissement.	["Laravel","react native","php"]	2026-12-30	3	2026-11-30	\N	\N	closed	13	2026-11-18 16:04:19	2026-11-19 11:09:02
4	10	1 étudiant en Génie logiciel et base de données (L3), mission de 2 mois	mission	1 étudiant est proposé aux entreprises : Génie logiciel et base de données (L3). Disponible à partir du 30 décembre 2026 pour une mission de 2 mois. Son portfolio est joint à cette proposition. Tous les profils ont été vérifiés par l'établissement.	["francais"]	2026-12-30	2	2026-12-05	\N	\N	filled	13	2026-11-20 08:22:10	2026-11-20 08:32:11
\.


--
-- Data for Name: university_students; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_students (id, university_id, user_id, program_id, student_number, full_name, email, level, academic_year, graduation_year, verification_status, verified_at, verified_by, verification_note, origin, placement_status, placement_company_id, placement_company_name, placement_title, placement_start, created_at, updated_at) FROM stdin;
1	10	4	1	\N	Lucas Rakoto	lucas@gmail.com	L3	2026-2027	\N	verified	2026-11-18 14:45:04	13	\N	university	searching	\N	\N	\N	\N	2026-11-18 14:45:04	2026-11-18 14:45:04
2	10	16	2	\N	Nyavo Ramanandriantsoa	nyavoramanandriantsoa@gmail.com	L3	2026-2027	\N	verified	2026-11-20 08:05:44	13	\N	university	internship	2	TotalEnergies	1 étudiant en Génie logiciel et base de données (L3), mission de 2 mois	2026-12-30	2026-11-20 08:05:45	2026-11-20 08:32:11
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, name, email, email_verified_at, password, remember_token, created_at, updated_at, role, phone, avatar_path, status, deleted_at, first_name, last_name, country, theme_preference, font_size, high_contrast, reduce_motion, provider, provider_id, last_login_at, resource_requests_last_seen_at, proposals_last_seen_at) FROM stdin;
1	Apple	mediahelp@gmail.com	\N	$2y$12$lRjlMAmivz2jqTbdipxGku9c83z.HCfpmJUpoNIGfjj4AhrnDsIPe	\N	2026-11-15 14:15:54	2026-11-17 09:48:34	company	\N	\N	active	\N	\N	\N	\N	light	normal	f	f	\N	\N	2026-11-15 17:19:18	\N	2026-11-15 23:08:05
4	Lucas Rakoto	lucas@gmail.com	\N	$2y$12$QeRAy7nYYsyiKhVh1rrH0O3lu7dbQ/0O2QP1q369VfeSgpY1rcgoa	\N	2026-11-15 14:40:32	2026-11-17 09:48:35	student	\N	avatars/ptioPJfkRNxvuPnlKsm5ROzFthWHAbsE0ffwDfvr.jpg	active	\N	\N	\N	\N	light	normal	f	f	\N	\N	2026-11-15 16:01:23	2026-11-15 16:01:23	2026-11-15 16:45:19
5	Diary Rasoanaivo	diary@gmail.com	\N	$2y$12$g7/2x0jMtkMGXPYCyVfo2OaQzI9BcwZ/alYqiZEvOear1ZC0XXrxW	\N	2026-11-15 14:57:54	2026-11-17 09:48:35	student	\N	avatars/DXSHC2HKyJemKeneRrwajDeIC7RF55xlWSWZVN3U.jpg	active	\N	\N	\N	\N	light	normal	f	f	\N	\N	2026-11-15 23:02:13	2026-11-15 23:02:14	2026-11-16 08:38:55
6	Marc Andriamanantsoa	marc@gmail.com	\N	$2y$12$lhBywrBzQHVrnKoWvK8YSOLMlrMUV0M0pH0QGxLqIFGhcdaO5n7YW	\N	2026-11-15 15:06:31	2026-11-17 09:48:35	employee	\N	avatars/TWILaNYZvW5h32ADWl0yaYs5wkomdbEt9fBzx3R2.png	active	\N	\N	\N	\N	light	normal	f	f	\N	\N	2026-11-16 22:54:29	2026-11-16 22:54:29	2026-11-15 17:32:42
10	Ecole Nationale de l'Informatique	eni@gmail.com	\N	$2y$12$u10KnmwTgghycQ3jnv1rYOFY46A1JXsBgAA716TjhNtarWqQ8QBJG	\N	2026-11-16 15:42:25	2026-11-17 15:27:53	university	\N	\N	active	2026-11-17 15:27:53	\N	\N	\N	light	normal	f	f	\N	\N	\N	2026-11-16 22:53:38	\N
7	Lovaniaina Candy	candylovaniaina@gmail.com	\N	$2y$12$hD0hFmcWM4W0EQvIiz0TMe3iAOp2tbxcK0gjQhiId2h1T9svnJ85S	\N	2026-11-15 22:28:27	2026-11-17 09:53:33	student	\N	avatars/drCSgTpahbV8uXtgJy6dpZKsc2AZMXmfoLj7GhAx.png	active	\N	\N	\N	\N	light	normal	f	f	google	114941913840609305737	2026-11-17 09:53:32	2026-11-17 09:53:33	2026-11-17 09:51:16
3	Air France-KLM	Air@gmail.com	\N	$2y$12$EyGn0O1PV6BB5vCYqWzI1uG8Fe49gk9Tv1ps0hf/UW7T.Y.vZWB8m	\N	2026-11-15 14:33:40	2026-11-18 09:18:51	company	\N	\N	active	\N	\N	\N	\N	light	normal	f	f	\N	\N	\N	\N	2026-11-18 09:18:51
8	Miariniaina Anthony Naivoson Rakotondrasoa	miariniainaanthony2713@gmail.com	\N	$2y$12$hD0hFmcWM4W0EQvIiz0TMe3iAOp2tbxcK0gjQhiId2h1T9svnJ85S	\N	2026-11-15 22:36:16	2026-11-17 00:43:04	student	\N	avatars/QSmAVvQ3fvvanWO5gqtTrKvRa7JRg5kgoHjVxd93.png	active	\N	\N	\N	\N	light	normal	f	f	google	117529956713209703960	2026-11-15 22:50:50	2026-11-15 22:50:50	2026-11-15 22:42:39
2	TotalEnergies	TotalEnergies@gmail.com	\N	$2y$12$wwAnfW8eML3yreGISjFuDeZ/qvAOq7Ws0mo4mkmHIfTIiNygA5DLa	\N	2026-11-15 14:27:26	2026-11-20 07:58:38	company	\N	\N	active	\N	\N	\N	\N	light	normal	f	f	\N	\N	2026-11-15 16:31:55	\N	2026-11-20 07:58:38
9	RAKOTOARIMANANA Harena Mariella	harena24@gmail.com	\N	$2y$12$b53mOjOv//foal0PsUbWfOZDmz8yER.KsOD0DFwEG50/da6IaJDPK	\N	2026-11-15 23:37:49	2026-11-17 09:48:36	employee	\N	employees/photos/x3rDXJDijLJmshNqp0HZ18InPcT5s267GGJLPklH.png	active	\N	\N	\N	\N	light	normal	f	f	\N	\N	\N	\N	\N
11	test	test@gmail.com	\N	$2y$12$MzAReZ6xc0opJ7.lL49Tr.7/gq350i7A0cZ7x5XS3Lvok9VJflxQu	\N	2026-11-17 09:52:09	2026-11-17 10:27:40	student	\N	\N	active	2026-11-17 10:27:40	\N	\N	\N	light	normal	f	f	\N	\N	2026-11-17 09:52:38	2026-11-17 09:52:39	2026-11-17 10:26:32
12	EMIT fianarantsoa	emitmlay@gmail.com	\N	$2y$12$zuR/9CCojK7aAo3SPxF0UeaGDVn.KKpvQMrpzTFYglDApkttJO1q2	\N	2026-11-17 10:29:33	2026-11-17 15:27:53	university	\N	\N	active	2026-11-17 15:27:53	\N	\N	\N	light	normal	f	f	\N	\N	\N	\N	\N
13	Ecole Nationale de l'Informatique	eni1@gmail.com	\N	$2y$12$DTCg9K91e2X0AgCu84tVYugEEAg4HyBcJKaWSW9cohTI/mKQIoVse	\N	2026-11-17 21:27:34	2026-11-17 21:27:34	university	\N	\N	active	\N	\N	\N	\N	dark	normal	f	f	\N	\N	\N	\N	\N
14	Clémént RAZAKARIVONY	cléement72@gmail.com	2026-11-18 15:04:33	$2y$12$Q6kP5xD.W/.SqWX0VAh19u875TDLuRnSRoB9Xg3dOpMSkHCu..cfe	\N	2026-11-18 15:04:33	2026-11-18 15:04:33	university	\N	\N	active	\N	\N	\N	\N	light	normal	f	f	\N	\N	\N	\N	\N
15	Ravaka RAJOROSON Manouella	ravakahanta@gmail.com	2026-11-18 15:07:24	$2y$12$TnCuE7M0mUHJjOnyZzViPuabgDsayoan.o8Pq7J1ED7eGepw8POWG	\N	2026-11-18 15:07:24	2026-11-18 15:07:24	university	\N	\N	active	\N	\N	\N	\N	light	normal	f	f	\N	\N	\N	\N	\N
16	Nyavo Ramanandriantsoa	nyavoramanandriantsoa@gmail.com	\N	$2y$12$dfoZ..06CFlkulSCf3yTsuWT8zhIv7NLF8d7zpLTvBAuEOzAu0B9m	\N	2026-11-20 08:02:44	2026-11-20 09:55:34	student	\N	\N	active	\N	\N	\N	\N	light	normal	f	f	google	116591581136134221547	2026-11-20 09:55:33	2026-11-20 09:55:34	\N
\.


--
-- Data for Name: verification_requests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.verification_requests (id, verifiable_type, verifiable_id, requested_by, reviewed_by, document_path, status, review_note, created_at, updated_at, deleted_at) FROM stdin;
1	App\\Models\\Company	1	1	\N	\N	pending	\N	2026-11-15 14:22:04	2026-11-15 14:22:04	\N
\.


--
-- Name: applications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.applications_id_seq', 3, true);


--
-- Name: availability_windows_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.availability_windows_id_seq', 1, false);


--
-- Name: certifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.certifications_id_seq', 1, true);


--
-- Name: companies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.companies_id_seq', 3, true);


--
-- Name: company_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.company_members_id_seq', 8, true);


--
-- Name: conversation_participants_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.conversation_participants_id_seq', 11, true);


--
-- Name: conversations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.conversations_id_seq', 5, true);


--
-- Name: document_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.document_history_id_seq', 8, true);


--
-- Name: document_versions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.document_versions_id_seq', 8, true);


--
-- Name: documents_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.documents_id_seq', 10, true);


--
-- Name: educations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.educations_id_seq', 4, true);


--
-- Name: employees_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.employees_id_seq', 13, true);


--
-- Name: experiences_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.experiences_id_seq', 2, true);


--
-- Name: failed_jobs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.failed_jobs_id_seq', 1, false);


--
-- Name: job_offer_skill_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.job_offer_skill_id_seq', 1, false);


--
-- Name: job_offers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.job_offers_id_seq', 5, true);


--
-- Name: jobs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.jobs_id_seq', 1, false);


--
-- Name: languages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.languages_id_seq', 2, true);


--
-- Name: match_interactions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.match_interactions_id_seq', 1, false);


--
-- Name: match_weights_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.match_weights_id_seq', 1, false);


--
-- Name: messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.messages_id_seq', 7, true);


--
-- Name: migrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.migrations_id_seq', 114, true);


--
-- Name: missions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.missions_id_seq', 8, true);


--
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.notifications_id_seq', 73, true);


--
-- Name: offer_comments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.offer_comments_id_seq', 1, false);


--
-- Name: offer_likes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.offer_likes_id_seq', 4, true);


--
-- Name: personal_access_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.personal_access_tokens_id_seq', 77, true);


--
-- Name: portfolio_projects_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.portfolio_projects_id_seq', 2, true);


--
-- Name: portfolios_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.portfolios_id_seq', 6, true);


--
-- Name: professional_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.professional_profiles_id_seq', 16, true);


--
-- Name: profile_skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.profile_skills_id_seq', 1, false);


--
-- Name: proposals_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.proposals_id_seq', 5, true);


--
-- Name: ratings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.ratings_id_seq', 2, true);


--
-- Name: resource_offer_waitlists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.resource_offer_waitlists_id_seq', 1, true);


--
-- Name: resource_offers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.resource_offers_id_seq', 2, true);


--
-- Name: resource_request_comments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.resource_request_comments_id_seq', 1, false);


--
-- Name: resource_request_likes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.resource_request_likes_id_seq', 8, true);


--
-- Name: resource_request_skill_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.resource_request_skill_id_seq', 1, true);


--
-- Name: resource_request_views_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.resource_request_views_id_seq', 3, true);


--
-- Name: resource_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.resource_requests_id_seq', 1, true);


--
-- Name: saved_searches_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.saved_searches_id_seq', 1, false);


--
-- Name: skill_aliases_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.skill_aliases_id_seq', 1, false);


--
-- Name: skill_categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.skill_categories_id_seq', 1, true);


--
-- Name: skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.skills_id_seq', 5, true);


--
-- Name: universities_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.universities_id_seq', 10, true);


--
-- Name: university_conventions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_conventions_id_seq', 1, true);


--
-- Name: university_departments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_departments_id_seq', 2, true);


--
-- Name: university_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_members_id_seq', 2, true);


--
-- Name: university_opportunities_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_opportunities_id_seq', 1, false);


--
-- Name: university_partnerships_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_partnerships_id_seq', 1, true);


--
-- Name: university_programs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_programs_id_seq', 2, true);


--
-- Name: university_resource_interests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_resource_interests_id_seq', 2, true);


--
-- Name: university_resource_offer_students_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_resource_offer_students_id_seq', 2, true);


--
-- Name: university_resource_offers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_resource_offers_id_seq', 4, true);


--
-- Name: university_students_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.university_students_id_seq', 2, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 16, true);


--
-- Name: verification_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.verification_requests_id_seq', 1, true);


--
-- Name: applications applications_job_offer_id_professional_profile_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT applications_job_offer_id_professional_profile_id_unique UNIQUE (job_offer_id, professional_profile_id);


--
-- Name: applications applications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT applications_pkey PRIMARY KEY (id);


--
-- Name: availability_windows availability_windows_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.availability_windows
    ADD CONSTRAINT availability_windows_pkey PRIMARY KEY (id);


--
-- Name: cache_locks cache_locks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cache_locks
    ADD CONSTRAINT cache_locks_pkey PRIMARY KEY (key);


--
-- Name: cache cache_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cache
    ADD CONSTRAINT cache_pkey PRIMARY KEY (key);


--
-- Name: certifications certifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.certifications
    ADD CONSTRAINT certifications_pkey PRIMARY KEY (id);


--
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (id);


--
-- Name: companies companies_slug_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_slug_unique UNIQUE (slug);


--
-- Name: company_members company_members_company_id_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.company_members
    ADD CONSTRAINT company_members_company_id_user_id_unique UNIQUE (company_id, user_id);


--
-- Name: company_members company_members_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.company_members
    ADD CONSTRAINT company_members_pkey PRIMARY KEY (id);


--
-- Name: conversation_participants conversation_participants_conversation_id_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversation_participants
    ADD CONSTRAINT conversation_participants_conversation_id_user_id_unique UNIQUE (conversation_id, user_id);


--
-- Name: conversation_participants conversation_participants_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversation_participants
    ADD CONSTRAINT conversation_participants_pkey PRIMARY KEY (id);


--
-- Name: conversations conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_pkey PRIMARY KEY (id);


--
-- Name: document_history document_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_history
    ADD CONSTRAINT document_history_pkey PRIMARY KEY (id);


--
-- Name: document_versions document_versions_document_id_version_number_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_versions
    ADD CONSTRAINT document_versions_document_id_version_number_unique UNIQUE (document_id, version_number);


--
-- Name: document_versions document_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_versions
    ADD CONSTRAINT document_versions_pkey PRIMARY KEY (id);


--
-- Name: documents documents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_pkey PRIMARY KEY (id);


--
-- Name: educations educations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.educations
    ADD CONSTRAINT educations_pkey PRIMARY KEY (id);


--
-- Name: employees employees_company_id_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_company_id_user_id_unique UNIQUE (company_id, user_id);


--
-- Name: employees employees_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_pkey PRIMARY KEY (id);


--
-- Name: experiences experiences_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.experiences
    ADD CONSTRAINT experiences_pkey PRIMARY KEY (id);


--
-- Name: failed_jobs failed_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.failed_jobs
    ADD CONSTRAINT failed_jobs_pkey PRIMARY KEY (id);


--
-- Name: failed_jobs failed_jobs_uuid_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.failed_jobs
    ADD CONSTRAINT failed_jobs_uuid_unique UNIQUE (uuid);


--
-- Name: job_batches job_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_batches
    ADD CONSTRAINT job_batches_pkey PRIMARY KEY (id);


--
-- Name: job_offer_skill job_offer_skill_job_offer_id_skill_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_offer_skill
    ADD CONSTRAINT job_offer_skill_job_offer_id_skill_id_unique UNIQUE (job_offer_id, skill_id);


--
-- Name: job_offer_skill job_offer_skill_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_offer_skill
    ADD CONSTRAINT job_offer_skill_pkey PRIMARY KEY (id);


--
-- Name: job_offers job_offers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_offers
    ADD CONSTRAINT job_offers_pkey PRIMARY KEY (id);


--
-- Name: jobs jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_pkey PRIMARY KEY (id);


--
-- Name: languages languages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.languages
    ADD CONSTRAINT languages_pkey PRIMARY KEY (id);


--
-- Name: languages languages_professional_profile_id_name_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.languages
    ADD CONSTRAINT languages_professional_profile_id_name_unique UNIQUE (professional_profile_id, name);


--
-- Name: match_interactions match_interactions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.match_interactions
    ADD CONSTRAINT match_interactions_pkey PRIMARY KEY (id);


--
-- Name: match_weights match_weights_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.match_weights
    ADD CONSTRAINT match_weights_pkey PRIMARY KEY (id);


--
-- Name: match_weights match_weights_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.match_weights
    ADD CONSTRAINT match_weights_user_id_unique UNIQUE (user_id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: migrations migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.migrations
    ADD CONSTRAINT migrations_pkey PRIMARY KEY (id);


--
-- Name: missions missions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_pkey PRIMARY KEY (id);


--
-- Name: missions missions_proposal_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_proposal_id_unique UNIQUE (proposal_id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: offer_comments offer_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offer_comments
    ADD CONSTRAINT offer_comments_pkey PRIMARY KEY (id);


--
-- Name: offer_likes offer_likes_job_offer_id_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offer_likes
    ADD CONSTRAINT offer_likes_job_offer_id_user_id_unique UNIQUE (job_offer_id, user_id);


--
-- Name: offer_likes offer_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offer_likes
    ADD CONSTRAINT offer_likes_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (email);


--
-- Name: personal_access_tokens personal_access_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_access_tokens
    ADD CONSTRAINT personal_access_tokens_pkey PRIMARY KEY (id);


--
-- Name: personal_access_tokens personal_access_tokens_token_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_access_tokens
    ADD CONSTRAINT personal_access_tokens_token_unique UNIQUE (token);


--
-- Name: portfolio_projects portfolio_projects_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portfolio_projects
    ADD CONSTRAINT portfolio_projects_pkey PRIMARY KEY (id);


--
-- Name: portfolios portfolios_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portfolios
    ADD CONSTRAINT portfolios_pkey PRIMARY KEY (id);


--
-- Name: portfolios portfolios_professional_profile_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portfolios
    ADD CONSTRAINT portfolios_professional_profile_id_unique UNIQUE (professional_profile_id);


--
-- Name: portfolios portfolios_public_slug_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portfolios
    ADD CONSTRAINT portfolios_public_slug_unique UNIQUE (public_slug);


--
-- Name: professional_profiles professional_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.professional_profiles
    ADD CONSTRAINT professional_profiles_pkey PRIMARY KEY (id);


--
-- Name: professional_profiles professional_profiles_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.professional_profiles
    ADD CONSTRAINT professional_profiles_user_id_unique UNIQUE (user_id);


--
-- Name: profile_skills profile_skills_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profile_skills
    ADD CONSTRAINT profile_skills_pkey PRIMARY KEY (id);


--
-- Name: profile_skills profile_skills_professional_profile_id_skill_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profile_skills
    ADD CONSTRAINT profile_skills_professional_profile_id_skill_id_unique UNIQUE (professional_profile_id, skill_id);


--
-- Name: proposals proposals_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_pkey PRIMARY KEY (id);


--
-- Name: proposals proposals_resource_request_id_professional_profile_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_resource_request_id_professional_profile_id_unique UNIQUE (resource_request_id, professional_profile_id);


--
-- Name: ratings ratings_mission_id_rated_by_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ratings
    ADD CONSTRAINT ratings_mission_id_rated_by_unique UNIQUE (mission_id, rated_by);


--
-- Name: ratings ratings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ratings
    ADD CONSTRAINT ratings_pkey PRIMARY KEY (id);


--
-- Name: resource_offer_skill resource_offer_skill_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offer_skill
    ADD CONSTRAINT resource_offer_skill_pkey PRIMARY KEY (resource_offer_id, skill_id);


--
-- Name: resource_offer_waitlists resource_offer_waitlists_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offer_waitlists
    ADD CONSTRAINT resource_offer_waitlists_pkey PRIMARY KEY (id);


--
-- Name: resource_offer_waitlists resource_offer_waitlists_resource_offer_id_company_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offer_waitlists
    ADD CONSTRAINT resource_offer_waitlists_resource_offer_id_company_id_unique UNIQUE (resource_offer_id, company_id);


--
-- Name: resource_offers resource_offers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offers
    ADD CONSTRAINT resource_offers_pkey PRIMARY KEY (id);


--
-- Name: resource_request_comments resource_request_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_comments
    ADD CONSTRAINT resource_request_comments_pkey PRIMARY KEY (id);


--
-- Name: resource_request_likes resource_request_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_likes
    ADD CONSTRAINT resource_request_likes_pkey PRIMARY KEY (id);


--
-- Name: resource_request_likes resource_request_likes_resource_request_id_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_likes
    ADD CONSTRAINT resource_request_likes_resource_request_id_user_id_unique UNIQUE (resource_request_id, user_id);


--
-- Name: resource_request_skill resource_request_skill_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_skill
    ADD CONSTRAINT resource_request_skill_pkey PRIMARY KEY (id);


--
-- Name: resource_request_skill resource_request_skill_resource_request_id_skill_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_skill
    ADD CONSTRAINT resource_request_skill_resource_request_id_skill_id_unique UNIQUE (resource_request_id, skill_id);


--
-- Name: resource_request_views resource_request_views_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_views
    ADD CONSTRAINT resource_request_views_pkey PRIMARY KEY (id);


--
-- Name: resource_request_views resource_request_views_resource_request_id_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_views
    ADD CONSTRAINT resource_request_views_resource_request_id_user_id_unique UNIQUE (resource_request_id, user_id);


--
-- Name: resource_requests resource_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_requests
    ADD CONSTRAINT resource_requests_pkey PRIMARY KEY (id);


--
-- Name: saved_searches saved_searches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.saved_searches
    ADD CONSTRAINT saved_searches_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: skill_aliases skill_aliases_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skill_aliases
    ADD CONSTRAINT skill_aliases_pkey PRIMARY KEY (id);


--
-- Name: skill_categories skill_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skill_categories
    ADD CONSTRAINT skill_categories_pkey PRIMARY KEY (id);


--
-- Name: skill_categories skill_categories_slug_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skill_categories
    ADD CONSTRAINT skill_categories_slug_unique UNIQUE (slug);


--
-- Name: skills skills_name_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_name_unique UNIQUE (name);


--
-- Name: skills skills_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_pkey PRIMARY KEY (id);


--
-- Name: skills skills_slug_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_slug_unique UNIQUE (slug);


--
-- Name: universities universities_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.universities
    ADD CONSTRAINT universities_pkey PRIMARY KEY (id);


--
-- Name: universities universities_slug_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.universities
    ADD CONSTRAINT universities_slug_unique UNIQUE (slug);


--
-- Name: university_conventions university_conventions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_conventions
    ADD CONSTRAINT university_conventions_pkey PRIMARY KEY (id);


--
-- Name: university_departments university_departments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_departments
    ADD CONSTRAINT university_departments_pkey PRIMARY KEY (id);


--
-- Name: university_members university_members_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_members
    ADD CONSTRAINT university_members_pkey PRIMARY KEY (id);


--
-- Name: university_members university_members_university_id_email_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_members
    ADD CONSTRAINT university_members_university_id_email_unique UNIQUE (university_id, email);


--
-- Name: university_opportunities university_opportunities_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_opportunities
    ADD CONSTRAINT university_opportunities_pkey PRIMARY KEY (id);


--
-- Name: university_partnerships university_partnerships_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_partnerships
    ADD CONSTRAINT university_partnerships_pkey PRIMARY KEY (id);


--
-- Name: university_partnerships university_partnerships_university_id_company_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_partnerships
    ADD CONSTRAINT university_partnerships_university_id_company_id_unique UNIQUE (university_id, company_id);


--
-- Name: university_programs university_programs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_programs
    ADD CONSTRAINT university_programs_pkey PRIMARY KEY (id);


--
-- Name: university_resource_interests university_resource_interests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_interests
    ADD CONSTRAINT university_resource_interests_pkey PRIMARY KEY (id);


--
-- Name: university_resource_offer_students university_resource_offer_students_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_offer_students
    ADD CONSTRAINT university_resource_offer_students_pkey PRIMARY KEY (id);


--
-- Name: university_resource_offers university_resource_offers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_offers
    ADD CONSTRAINT university_resource_offers_pkey PRIMARY KEY (id);


--
-- Name: university_students university_students_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_students
    ADD CONSTRAINT university_students_pkey PRIMARY KEY (id);


--
-- Name: university_students university_students_university_id_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_students
    ADD CONSTRAINT university_students_university_id_user_id_unique UNIQUE (university_id, user_id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: verification_requests verification_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_requests
    ADD CONSTRAINT verification_requests_pkey PRIMARY KEY (id);


--
-- Name: applications_status_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX applications_status_index ON public.applications USING btree (status);


--
-- Name: availability_windows_professional_profile_id_start_at_end_at_in; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX availability_windows_professional_profile_id_start_at_end_at_in ON public.availability_windows USING btree (professional_profile_id, start_at, end_at);


--
-- Name: availability_windows_professional_profile_id_status_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX availability_windows_professional_profile_id_status_index ON public.availability_windows USING btree (professional_profile_id, status);


--
-- Name: cache_expiration_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cache_expiration_index ON public.cache USING btree (expiration);


--
-- Name: cache_locks_expiration_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cache_locks_expiration_index ON public.cache_locks USING btree (expiration);


--
-- Name: certifications_professional_profile_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX certifications_professional_profile_id_index ON public.certifications USING btree (professional_profile_id);


--
-- Name: companies_owner_user_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX companies_owner_user_id_index ON public.companies USING btree (owner_user_id);


--
-- Name: conversations_subject_type_subject_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX conversations_subject_type_subject_id_index ON public.conversations USING btree (subject_type, subject_id);


--
-- Name: document_history_action_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX document_history_action_index ON public.document_history USING btree (action);


--
-- Name: document_history_document_id_created_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX document_history_document_id_created_at_index ON public.document_history USING btree (document_id, created_at);


--
-- Name: document_versions_document_id_created_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX document_versions_document_id_created_at_index ON public.document_versions USING btree (document_id, created_at);


--
-- Name: documents_document_type_status_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX documents_document_type_status_index ON public.documents USING btree (document_type, status);


--
-- Name: documents_documentable_type_documentable_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX documents_documentable_type_documentable_id_index ON public.documents USING btree (documentable_type, documentable_id);


--
-- Name: documents_expires_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX documents_expires_at_index ON public.documents USING btree (expires_at);


--
-- Name: educations_professional_profile_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX educations_professional_profile_id_index ON public.educations USING btree (professional_profile_id);


--
-- Name: experiences_professional_profile_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX experiences_professional_profile_id_index ON public.experiences USING btree (professional_profile_id);


--
-- Name: failed_jobs_connection_queue_failed_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX failed_jobs_connection_queue_failed_at_index ON public.failed_jobs USING btree (connection, queue, failed_at);


--
-- Name: job_offers_country_city_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX job_offers_country_city_index ON public.job_offers USING btree (country, city);


--
-- Name: job_offers_status_offer_type_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX job_offers_status_offer_type_index ON public.job_offers USING btree (status, offer_type);


--
-- Name: jobs_queue_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX jobs_queue_index ON public.jobs USING btree (queue);


--
-- Name: match_interactions_target_type_target_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX match_interactions_target_type_target_id_index ON public.match_interactions USING btree (target_type, target_id);


--
-- Name: match_interactions_user_id_action_created_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX match_interactions_user_id_action_created_at_index ON public.match_interactions USING btree (user_id, action, created_at);


--
-- Name: messages_conversation_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX messages_conversation_id_index ON public.messages USING btree (conversation_id);


--
-- Name: missions_status_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX missions_status_index ON public.missions USING btree (status);


--
-- Name: notifications_subject_type_subject_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX notifications_subject_type_subject_id_index ON public.notifications USING btree (subject_type, subject_id);


--
-- Name: notifications_user_id_read_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX notifications_user_id_read_at_index ON public.notifications USING btree (user_id, read_at);


--
-- Name: personal_access_tokens_expires_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX personal_access_tokens_expires_at_index ON public.personal_access_tokens USING btree (expires_at);


--
-- Name: personal_access_tokens_tokenable_type_tokenable_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX personal_access_tokens_tokenable_type_tokenable_id_index ON public.personal_access_tokens USING btree (tokenable_type, tokenable_id);


--
-- Name: portfolio_projects_portfolio_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX portfolio_projects_portfolio_id_index ON public.portfolio_projects USING btree (portfolio_id);


--
-- Name: professional_profiles_profile_type_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX professional_profiles_profile_type_index ON public.professional_profiles USING btree (profile_type);


--
-- Name: proposals_expires_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX proposals_expires_at_index ON public.proposals USING btree (expires_at);


--
-- Name: proposals_status_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX proposals_status_index ON public.proposals USING btree (status);


--
-- Name: proposals_to_company_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX proposals_to_company_id_index ON public.proposals USING btree (to_company_id);


--
-- Name: resource_offer_waitlists_status_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX resource_offer_waitlists_status_index ON public.resource_offer_waitlists USING btree (status);


--
-- Name: resource_offers_country_city_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX resource_offers_country_city_index ON public.resource_offers USING btree (country, city);


--
-- Name: resource_offers_start_at_end_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX resource_offers_start_at_end_at_index ON public.resource_offers USING btree (start_at, end_at);


--
-- Name: resource_offers_status_visibility_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX resource_offers_status_visibility_index ON public.resource_offers USING btree (status, visibility);


--
-- Name: resource_requests_author_type_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX resource_requests_author_type_index ON public.resource_requests USING btree (author_type);


--
-- Name: resource_requests_start_at_end_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX resource_requests_start_at_end_at_index ON public.resource_requests USING btree (start_at, end_at);


--
-- Name: resource_requests_status_expires_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX resource_requests_status_expires_at_index ON public.resource_requests USING btree (status, expires_at);


--
-- Name: resource_requests_status_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX resource_requests_status_index ON public.resource_requests USING btree (status);


--
-- Name: resource_requests_urgency_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX resource_requests_urgency_index ON public.resource_requests USING btree (urgency);


--
-- Name: saved_searches_user_id_created_at_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX saved_searches_user_id_created_at_index ON public.saved_searches USING btree (user_id, created_at);


--
-- Name: sessions_last_activity_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX sessions_last_activity_index ON public.sessions USING btree (last_activity);


--
-- Name: sessions_user_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX sessions_user_id_index ON public.sessions USING btree (user_id);


--
-- Name: skill_aliases_alias_slug_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX skill_aliases_alias_slug_index ON public.skill_aliases USING btree (alias_slug);


--
-- Name: universities_owner_user_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX universities_owner_user_id_index ON public.universities USING btree (owner_user_id);


--
-- Name: university_students_university_id_verification_status_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX university_students_university_id_verification_status_index ON public.university_students USING btree (university_id, verification_status);


--
-- Name: users_provider_provider_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX users_provider_provider_id_index ON public.users USING btree (provider, provider_id);


--
-- Name: verification_requests_status_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX verification_requests_status_index ON public.verification_requests USING btree (status);


--
-- Name: verification_requests_verifiable_type_verifiable_id_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX verification_requests_verifiable_type_verifiable_id_index ON public.verification_requests USING btree (verifiable_type, verifiable_id);


--
-- Name: applications applications_job_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT applications_job_offer_id_foreign FOREIGN KEY (job_offer_id) REFERENCES public.job_offers(id) ON DELETE CASCADE;


--
-- Name: applications applications_portfolio_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT applications_portfolio_id_foreign FOREIGN KEY (portfolio_id) REFERENCES public.portfolios(id) ON DELETE SET NULL;


--
-- Name: applications applications_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT applications_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: availability_windows availability_windows_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.availability_windows
    ADD CONSTRAINT availability_windows_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: certifications certifications_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.certifications
    ADD CONSTRAINT certifications_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: companies companies_owner_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_owner_user_id_foreign FOREIGN KEY (owner_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: company_members company_members_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.company_members
    ADD CONSTRAINT company_members_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: company_members company_members_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.company_members
    ADD CONSTRAINT company_members_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: conversation_participants conversation_participants_conversation_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversation_participants
    ADD CONSTRAINT conversation_participants_conversation_id_foreign FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;


--
-- Name: conversation_participants conversation_participants_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversation_participants
    ADD CONSTRAINT conversation_participants_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: document_history document_history_document_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_history
    ADD CONSTRAINT document_history_document_id_foreign FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE CASCADE;


--
-- Name: document_history document_history_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_history
    ADD CONSTRAINT document_history_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: document_versions document_versions_document_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_versions
    ADD CONSTRAINT document_versions_document_id_foreign FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE CASCADE;


--
-- Name: document_versions document_versions_uploaded_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_versions
    ADD CONSTRAINT document_versions_uploaded_by_foreign FOREIGN KEY (uploaded_by) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: documents documents_signed_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_signed_by_foreign FOREIGN KEY (signed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: documents documents_uploaded_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_uploaded_by_foreign FOREIGN KEY (uploaded_by) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: educations educations_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.educations
    ADD CONSTRAINT educations_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: employees employees_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: employees employees_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: experiences experiences_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.experiences
    ADD CONSTRAINT experiences_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: job_offer_skill job_offer_skill_job_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_offer_skill
    ADD CONSTRAINT job_offer_skill_job_offer_id_foreign FOREIGN KEY (job_offer_id) REFERENCES public.job_offers(id) ON DELETE CASCADE;


--
-- Name: job_offer_skill job_offer_skill_skill_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_offer_skill
    ADD CONSTRAINT job_offer_skill_skill_id_foreign FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE;


--
-- Name: job_offers job_offers_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_offers
    ADD CONSTRAINT job_offers_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: job_offers job_offers_created_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_offers
    ADD CONSTRAINT job_offers_created_by_foreign FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: languages languages_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.languages
    ADD CONSTRAINT languages_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: match_interactions match_interactions_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.match_interactions
    ADD CONSTRAINT match_interactions_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: match_weights match_weights_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.match_weights
    ADD CONSTRAINT match_weights_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: messages messages_conversation_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_conversation_id_foreign FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;


--
-- Name: messages messages_sender_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_id_foreign FOREIGN KEY (sender_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: missions missions_job_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_job_offer_id_foreign FOREIGN KEY (job_offer_id) REFERENCES public.job_offers(id) ON DELETE SET NULL;


--
-- Name: missions missions_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: missions missions_proposal_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_proposal_id_foreign FOREIGN KEY (proposal_id) REFERENCES public.proposals(id) ON DELETE CASCADE;


--
-- Name: missions missions_requesting_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_requesting_company_id_foreign FOREIGN KEY (requesting_company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: missions missions_resource_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_resource_offer_id_foreign FOREIGN KEY (resource_offer_id) REFERENCES public.resource_offers(id) ON DELETE SET NULL;


--
-- Name: missions missions_supplying_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_supplying_company_id_foreign FOREIGN KEY (supplying_company_id) REFERENCES public.companies(id) ON DELETE SET NULL;


--
-- Name: notifications notifications_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: offer_comments offer_comments_job_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offer_comments
    ADD CONSTRAINT offer_comments_job_offer_id_foreign FOREIGN KEY (job_offer_id) REFERENCES public.job_offers(id) ON DELETE CASCADE;


--
-- Name: offer_comments offer_comments_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offer_comments
    ADD CONSTRAINT offer_comments_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: offer_likes offer_likes_job_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offer_likes
    ADD CONSTRAINT offer_likes_job_offer_id_foreign FOREIGN KEY (job_offer_id) REFERENCES public.job_offers(id) ON DELETE CASCADE;


--
-- Name: offer_likes offer_likes_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offer_likes
    ADD CONSTRAINT offer_likes_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: portfolio_projects portfolio_projects_portfolio_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portfolio_projects
    ADD CONSTRAINT portfolio_projects_portfolio_id_foreign FOREIGN KEY (portfolio_id) REFERENCES public.portfolios(id) ON DELETE CASCADE;


--
-- Name: portfolios portfolios_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.portfolios
    ADD CONSTRAINT portfolios_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: professional_profiles professional_profiles_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.professional_profiles
    ADD CONSTRAINT professional_profiles_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: profile_skills profile_skills_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profile_skills
    ADD CONSTRAINT profile_skills_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: profile_skills profile_skills_skill_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profile_skills
    ADD CONSTRAINT profile_skills_skill_id_foreign FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE;


--
-- Name: proposals proposals_job_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_job_offer_id_foreign FOREIGN KEY (job_offer_id) REFERENCES public.job_offers(id) ON DELETE SET NULL;


--
-- Name: proposals proposals_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: proposals proposals_proposed_by_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_proposed_by_company_id_foreign FOREIGN KEY (proposed_by_company_id) REFERENCES public.companies(id) ON DELETE SET NULL;


--
-- Name: proposals proposals_resource_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_resource_offer_id_foreign FOREIGN KEY (resource_offer_id) REFERENCES public.resource_offers(id) ON DELETE SET NULL;


--
-- Name: proposals proposals_resource_request_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_resource_request_id_foreign FOREIGN KEY (resource_request_id) REFERENCES public.resource_requests(id) ON DELETE CASCADE;


--
-- Name: proposals proposals_to_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_to_company_id_foreign FOREIGN KEY (to_company_id) REFERENCES public.companies(id) ON DELETE SET NULL;


--
-- Name: ratings ratings_mission_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ratings
    ADD CONSTRAINT ratings_mission_id_foreign FOREIGN KEY (mission_id) REFERENCES public.missions(id) ON DELETE CASCADE;


--
-- Name: ratings ratings_rated_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ratings
    ADD CONSTRAINT ratings_rated_by_foreign FOREIGN KEY (rated_by) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: resource_offer_skill resource_offer_skill_resource_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offer_skill
    ADD CONSTRAINT resource_offer_skill_resource_offer_id_foreign FOREIGN KEY (resource_offer_id) REFERENCES public.resource_offers(id) ON DELETE CASCADE;


--
-- Name: resource_offer_skill resource_offer_skill_skill_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offer_skill
    ADD CONSTRAINT resource_offer_skill_skill_id_foreign FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE;


--
-- Name: resource_offer_waitlists resource_offer_waitlists_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offer_waitlists
    ADD CONSTRAINT resource_offer_waitlists_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: resource_offer_waitlists resource_offer_waitlists_resource_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offer_waitlists
    ADD CONSTRAINT resource_offer_waitlists_resource_offer_id_foreign FOREIGN KEY (resource_offer_id) REFERENCES public.resource_offers(id) ON DELETE CASCADE;


--
-- Name: resource_offer_waitlists resource_offer_waitlists_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offer_waitlists
    ADD CONSTRAINT resource_offer_waitlists_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: resource_offers resource_offers_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offers
    ADD CONSTRAINT resource_offers_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: resource_offers resource_offers_professional_profile_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_offers
    ADD CONSTRAINT resource_offers_professional_profile_id_foreign FOREIGN KEY (professional_profile_id) REFERENCES public.professional_profiles(id) ON DELETE CASCADE;


--
-- Name: resource_request_comments resource_request_comments_resource_request_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_comments
    ADD CONSTRAINT resource_request_comments_resource_request_id_foreign FOREIGN KEY (resource_request_id) REFERENCES public.resource_requests(id) ON DELETE CASCADE;


--
-- Name: resource_request_comments resource_request_comments_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_comments
    ADD CONSTRAINT resource_request_comments_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: resource_request_likes resource_request_likes_resource_request_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_likes
    ADD CONSTRAINT resource_request_likes_resource_request_id_foreign FOREIGN KEY (resource_request_id) REFERENCES public.resource_requests(id) ON DELETE CASCADE;


--
-- Name: resource_request_likes resource_request_likes_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_likes
    ADD CONSTRAINT resource_request_likes_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: resource_request_skill resource_request_skill_resource_request_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_skill
    ADD CONSTRAINT resource_request_skill_resource_request_id_foreign FOREIGN KEY (resource_request_id) REFERENCES public.resource_requests(id) ON DELETE CASCADE;


--
-- Name: resource_request_skill resource_request_skill_skill_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_skill
    ADD CONSTRAINT resource_request_skill_skill_id_foreign FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE;


--
-- Name: resource_request_views resource_request_views_resource_request_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_views
    ADD CONSTRAINT resource_request_views_resource_request_id_foreign FOREIGN KEY (resource_request_id) REFERENCES public.resource_requests(id) ON DELETE CASCADE;


--
-- Name: resource_request_views resource_request_views_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_request_views
    ADD CONSTRAINT resource_request_views_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: resource_requests resource_requests_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_requests
    ADD CONSTRAINT resource_requests_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: resource_requests resource_requests_created_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.resource_requests
    ADD CONSTRAINT resource_requests_created_by_foreign FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: saved_searches saved_searches_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.saved_searches
    ADD CONSTRAINT saved_searches_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE SET NULL;


--
-- Name: saved_searches saved_searches_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.saved_searches
    ADD CONSTRAINT saved_searches_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: skill_aliases skill_aliases_skill_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skill_aliases
    ADD CONSTRAINT skill_aliases_skill_id_foreign FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE;


--
-- Name: skill_categories skill_categories_parent_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skill_categories
    ADD CONSTRAINT skill_categories_parent_id_foreign FOREIGN KEY (parent_id) REFERENCES public.skill_categories(id) ON DELETE SET NULL;


--
-- Name: skills skills_skill_category_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_skill_category_id_foreign FOREIGN KEY (skill_category_id) REFERENCES public.skill_categories(id) ON DELETE SET NULL;


--
-- Name: universities universities_owner_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.universities
    ADD CONSTRAINT universities_owner_user_id_foreign FOREIGN KEY (owner_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: universities universities_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.universities
    ADD CONSTRAINT universities_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: university_conventions university_conventions_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_conventions
    ADD CONSTRAINT university_conventions_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE SET NULL;


--
-- Name: university_conventions university_conventions_created_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_conventions
    ADD CONSTRAINT university_conventions_created_by_foreign FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: university_conventions university_conventions_student_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_conventions
    ADD CONSTRAINT university_conventions_student_id_foreign FOREIGN KEY (student_id) REFERENCES public.university_students(id) ON DELETE CASCADE;


--
-- Name: university_conventions university_conventions_university_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_conventions
    ADD CONSTRAINT university_conventions_university_id_foreign FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE;


--
-- Name: university_departments university_departments_university_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_departments
    ADD CONSTRAINT university_departments_university_id_foreign FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE;


--
-- Name: university_members university_members_university_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_members
    ADD CONSTRAINT university_members_university_id_foreign FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE;


--
-- Name: university_members university_members_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_members
    ADD CONSTRAINT university_members_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: university_opportunities university_opportunities_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_opportunities
    ADD CONSTRAINT university_opportunities_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE SET NULL;


--
-- Name: university_opportunities university_opportunities_created_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_opportunities
    ADD CONSTRAINT university_opportunities_created_by_foreign FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: university_opportunities university_opportunities_program_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_opportunities
    ADD CONSTRAINT university_opportunities_program_id_foreign FOREIGN KEY (program_id) REFERENCES public.university_programs(id) ON DELETE SET NULL;


--
-- Name: university_opportunities university_opportunities_university_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_opportunities
    ADD CONSTRAINT university_opportunities_university_id_foreign FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE;


--
-- Name: university_partnerships university_partnerships_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_partnerships
    ADD CONSTRAINT university_partnerships_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: university_partnerships university_partnerships_university_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_partnerships
    ADD CONSTRAINT university_partnerships_university_id_foreign FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE;


--
-- Name: university_programs university_programs_department_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_programs
    ADD CONSTRAINT university_programs_department_id_foreign FOREIGN KEY (department_id) REFERENCES public.university_departments(id) ON DELETE SET NULL;


--
-- Name: university_programs university_programs_university_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_programs
    ADD CONSTRAINT university_programs_university_id_foreign FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE;


--
-- Name: university_resource_interests university_resource_interests_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_interests
    ADD CONSTRAINT university_resource_interests_company_id_foreign FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: university_resource_interests university_resource_interests_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_interests
    ADD CONSTRAINT university_resource_interests_offer_id_foreign FOREIGN KEY (offer_id) REFERENCES public.university_resource_offers(id) ON DELETE CASCADE;


--
-- Name: university_resource_offer_students university_resource_offer_students_offer_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_offer_students
    ADD CONSTRAINT university_resource_offer_students_offer_id_foreign FOREIGN KEY (offer_id) REFERENCES public.university_resource_offers(id) ON DELETE CASCADE;


--
-- Name: university_resource_offer_students university_resource_offer_students_student_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_offer_students
    ADD CONSTRAINT university_resource_offer_students_student_id_foreign FOREIGN KEY (student_id) REFERENCES public.university_students(id) ON DELETE CASCADE;


--
-- Name: university_resource_offers university_resource_offers_created_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_offers
    ADD CONSTRAINT university_resource_offers_created_by_foreign FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: university_resource_offers university_resource_offers_target_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_offers
    ADD CONSTRAINT university_resource_offers_target_company_id_foreign FOREIGN KEY (target_company_id) REFERENCES public.companies(id) ON DELETE SET NULL;


--
-- Name: university_resource_offers university_resource_offers_university_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_resource_offers
    ADD CONSTRAINT university_resource_offers_university_id_foreign FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE;


--
-- Name: university_students university_students_placement_company_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_students
    ADD CONSTRAINT university_students_placement_company_id_foreign FOREIGN KEY (placement_company_id) REFERENCES public.companies(id) ON DELETE SET NULL;


--
-- Name: university_students university_students_program_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_students
    ADD CONSTRAINT university_students_program_id_foreign FOREIGN KEY (program_id) REFERENCES public.university_programs(id) ON DELETE SET NULL;


--
-- Name: university_students university_students_university_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_students
    ADD CONSTRAINT university_students_university_id_foreign FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE CASCADE;


--
-- Name: university_students university_students_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_students
    ADD CONSTRAINT university_students_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: university_students university_students_verified_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_students
    ADD CONSTRAINT university_students_verified_by_foreign FOREIGN KEY (verified_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: verification_requests verification_requests_requested_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_requests
    ADD CONSTRAINT verification_requests_requested_by_foreign FOREIGN KEY (requested_by) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: verification_requests verification_requests_reviewed_by_foreign; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_requests
    ADD CONSTRAINT verification_requests_reviewed_by_foreign FOREIGN KEY (reviewed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict nbBlhSC7uS6s1NkMEOKXjuMGHIE3zjfBegJOFR2DrOfrzFrhcEkhnKcHvPRoQ7e

