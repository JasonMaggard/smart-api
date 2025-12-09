import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateDocumentationAndUsageTables1765314302332 implements MigrationInterface {
    name = 'CreateDocumentationAndUsageTables1765314302332'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "documentation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "endpoint_path" character varying(255) NOT NULL, "http_method" character varying(10) NOT NULL, "description" text, "parameters" jsonb, "response_schema" jsonb, "code_examples" jsonb, "llm_model" character varying(50), "token_count" integer, "generated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_8008c22665a2dc975084f0db8f9" UNIQUE ("endpoint_path", "http_method"), CONSTRAINT "PK_5bd6f5f1b06e11515e4174b020f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_8008c22665a2dc975084f0db8f" ON "documentation" ("endpoint_path", "http_method") `);
        await queryRunner.query(`CREATE TABLE "api_usage_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "endpoint_path" character varying(255) NOT NULL, "http_method" character varying(10) NOT NULL, "params_used" jsonb, "response_time_ms" integer, "status_code" integer, "user_agent" character varying(255), "ip_address" character varying(45), "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_44911ac00797b4afb1be1cac1a9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_7a468e1f171c8cb0d839e54d09" ON "api_usage_logs" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_afec444c9c310f84f56a979a6b" ON "api_usage_logs" ("endpoint_path", "http_method") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_afec444c9c310f84f56a979a6b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7a468e1f171c8cb0d839e54d09"`);
        await queryRunner.query(`DROP TABLE "api_usage_logs"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8008c22665a2dc975084f0db8f"`);
        await queryRunner.query(`DROP TABLE "documentation"`);
    }

}
