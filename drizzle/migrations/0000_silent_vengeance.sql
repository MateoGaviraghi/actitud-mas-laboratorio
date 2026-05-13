CREATE SEQUENCE IF NOT EXISTS "seq_protocol_number" START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;--> statement-breakpoint
CREATE TYPE "public"."attachment_kind" AS ENUM('prescripcion', 'autorizacion', 'dni', 'otros');--> statement-breakpoint
CREATE TYPE "public"."order_origin" AS ENUM('ambulatorio', 'internacion', 'urgencia');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('borrador', 'confirmada', 'en_proceso', 'resultados_cargados', 'emitida', 'entregada', 'anulada');--> statement-breakpoint
CREATE TYPE "public"."sex" AS ENUM('F', 'M', 'X');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('admin', 'recepcion', 'bioquimico');--> statement-breakpoint
CREATE TYPE "public"."authorization_status" AS ENUM('no_aplica', 'pendiente', 'autorizada', 'rechazada');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('efectivo', 'debito', 'credito', 'transferencia', 'mp', 'cuenta_corriente');--> statement-breakpoint
CREATE TYPE "public"."result_flag" AS ENUM('normal', 'low', 'high', 'critical_low', 'critical_high');--> statement-breakpoint
CREATE TABLE "attachment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"kind" "attachment_kind" NOT NULL,
	"storage_path" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"uploaded_by" uuid,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"ip" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "insurer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"requires_authorization" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "insurer_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "lab_config" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legal_name" text NOT NULL,
	"cuit" text NOT NULL,
	"street_address" text NOT NULL,
	"city" text NOT NULL,
	"province" text NOT NULL,
	"phone" text,
	"email" text,
	"signing_professional_name" text NOT NULL,
	"signing_professional_mp" text NOT NULL,
	"signing_signature_path" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_practice" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"practice_id" uuid NOT NULL,
	"nbu_code_snapshot" text NOT NULL,
	"name_snapshot" text NOT NULL,
	"units_snapshot" numeric(8, 2) NOT NULL,
	"ub_value_snapshot" numeric(12, 2) NOT NULL,
	"price_particular" numeric(12, 2) NOT NULL,
	"price_insurer" numeric(12, 2) NOT NULL,
	"patient_copay" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"authorization_status" "authorization_status" DEFAULT 'no_aplica' NOT NULL,
	"authorization_code" text,
	"include_in_report" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"protocol_number" integer DEFAULT nextval('seq_protocol_number') NOT NULL,
	"patient_id" uuid NOT NULL,
	"insurer_id" uuid NOT NULL,
	"insurance_affiliate_number" text,
	"referring_doctor_name" text,
	"referring_doctor_mp" text,
	"diagnosis" text,
	"origin" "order_origin" NOT NULL,
	"order_date" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "order_status" DEFAULT 'borrador' NOT NULL,
	"is_urgent" boolean DEFAULT false NOT NULL,
	"notes" text,
	"total_particular" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"total_insurer" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"total_patient_copay" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"ub_value_used" numeric(12, 2),
	"pdf_report_path" text,
	"pdf_report_issued_at" timestamp with time zone,
	"pdf_report_signed_by" uuid,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_protocol_number_unique" UNIQUE("protocol_number")
);
--> statement-breakpoint
CREATE TABLE "patient" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dni" text NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"sex" "sex" NOT NULL,
	"birth_date" timestamp NOT NULL,
	"phone" text,
	"email" text,
	"street_address" text,
	"city" text,
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "payment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"method" "payment_method" NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"reference" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nbu_code" text NOT NULL,
	"name" text NOT NULL,
	"short_name" text,
	"category" text,
	"section" text,
	"units" numeric(8, 2) NOT NULL,
	"requires_authorization" boolean DEFAULT false NOT NULL,
	"reference_value_template" jsonb,
	"is_special_act" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "practice_nbu_code_unique" UNIQUE("nbu_code")
);
--> statement-breakpoint
CREATE TABLE "result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_practice_id" uuid NOT NULL,
	"value_numeric" numeric(20, 6),
	"value_text" text,
	"unit" text,
	"reference_range_low" numeric(20, 6),
	"reference_range_high" numeric(20, 6),
	"flag" "result_flag",
	"methodology" text,
	"notes" text,
	"entered_by" uuid,
	"entered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	CONSTRAINT "result_order_practice_id_unique" UNIQUE("order_practice_id")
);
--> statement-breakpoint
CREATE TABLE "ub_value" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"insurer_id" uuid NOT NULL,
	"valid_from" date NOT NULL,
	"valid_to" date,
	"value" numeric(12, 2) NOT NULL,
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"display_name" text NOT NULL,
	"role" "user_role" NOT NULL,
	"matricula" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "attachment" ADD CONSTRAINT "attachment_order_id_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."order"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attachment" ADD CONSTRAINT "attachment_uploaded_by_user_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_practice" ADD CONSTRAINT "order_practice_order_id_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."order"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_practice" ADD CONSTRAINT "order_practice_practice_id_practice_id_fk" FOREIGN KEY ("practice_id") REFERENCES "public"."practice"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_insurer_id_insurer_id_fk" FOREIGN KEY ("insurer_id") REFERENCES "public"."insurer"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_pdf_report_signed_by_user_id_fk" FOREIGN KEY ("pdf_report_signed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_order_id_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."order"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "result" ADD CONSTRAINT "result_order_practice_id_order_practice_id_fk" FOREIGN KEY ("order_practice_id") REFERENCES "public"."order_practice"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "result" ADD CONSTRAINT "result_entered_by_user_id_fk" FOREIGN KEY ("entered_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "result" ADD CONSTRAINT "result_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ub_value" ADD CONSTRAINT "ub_value_insurer_id_insurer_id_fk" FOREIGN KEY ("insurer_id") REFERENCES "public"."insurer"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ub_value" ADD CONSTRAINT "ub_value_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_log_actor_idx" ON "audit_log" USING btree ("actor_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" USING btree ("entity","entity_id");--> statement-breakpoint
CREATE INDEX "order_patient_date_idx" ON "order" USING btree ("patient_id","order_date");--> statement-breakpoint
CREATE INDEX "order_status_date_idx" ON "order" USING btree ("status","order_date");--> statement-breakpoint
CREATE UNIQUE INDEX "patient_dni_active_idx" ON "patient" USING btree ("dni") WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX "patient_last_name_idx" ON "patient" USING btree ("last_name");--> statement-breakpoint
CREATE INDEX "patient_email_idx" ON "patient" USING btree ("email");--> statement-breakpoint
CREATE INDEX "practice_section_active_idx" ON "practice" USING btree ("section","active");--> statement-breakpoint
CREATE INDEX "ub_value_insurer_from_idx" ON "ub_value" USING btree ("insurer_id","valid_from");--> statement-breakpoint
CREATE UNIQUE INDEX "ub_value_insurer_open_idx" ON "ub_value" USING btree ("insurer_id") WHERE valid_to IS NULL;