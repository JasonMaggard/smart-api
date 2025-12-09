import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Setup Swagger/OpenAPI documentation
  const config = new DocumentBuilder()
    .setTitle('Smart API Documentation Generator')
    .setDescription('Auto-generate, maintain, and optimize API documentation using LLMs')
    .setVersion('1.0.0')
    .addTag('API', 'Example API endpoints (Users, Posts)')
    .addTag('Documentation', 'Auto-documentation generation')
    .addTag('Analytics', 'API usage analytics')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
  console.log(`Application is running on: http://localhost:${process.env.PORT ?? 3000}`);
  console.log(`Swagger UI available at: http://localhost:${process.env.PORT ?? 3000}/api/docs`);
}
bootstrap();
