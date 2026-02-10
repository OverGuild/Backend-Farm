import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // CORS
  app.enableCors({
    origin: [
      "https://the-valley.xyz",
      "https://www.the-valley.xyz",
      "https://dev.the-valley.xyz",
      "https://overguild.com",
      "https://www.overguild.com",
      "https://dev.overguild.com",
      "http://localhost:3000",
      "http://localhost:8080",
    ],
    credentials: true,
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Accept", "Authorization"],
  });

  // Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle("OverGuild API")
    .setDescription("GameFi Backend - Social Farming & Missions")
    .setVersion("1.0.0")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        name: "JWT",
        description: "Enter JWT token",
        in: "header",
      },
      "JWT-auth",
    )
    .addSecurityRequirements({ "JWT-auth": [] })
    .addTag("Auth", "Authentication")
    .addTag("User", "User management")
    .addTag("Inventory", "Inventory management")
    .addTag("Plant", "Plant lifecycle")
    .addTag("Seed", "Seed operations")
    .addTag("Fertilizer", "Fertilizer & composting")
    .addTag("Events", "Event check-in")
    .addTag("Missions", "Missions & rewards")
    .addTag("Soulbound Tokens", "Achievement badges")
    .addTag("Progression", "User progression")
    .addTag("Land", "Land management")
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api", app, document);

  // Check if we should start the HTTP server
  // Default is true unless explicitly disabled
  const enableApi = process.env.ENABLE_API !== "false";

  if (enableApi) {
    const port = process.env.PORT ?? 3000;
    await app.listen(port);
    console.log(`🚀 Server running on http://localhost:${port}`);
    console.log(`📚 Swagger docs: http://localhost:${port}/api`);
  } else {
    // For Worker/Cron mode, we just need the app context
    await app.init();
    console.log(
      `🤖 Application initialized in Worker/Cron mode (No HTTP Server)`,
    );
  }
}
void bootstrap();
