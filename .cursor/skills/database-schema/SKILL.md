---
name: database-schema
description: Diseñar, modificar y optimizar schemas de base de datos usando Prisma. Usar cuando se necesite crear o modificar modelos de datos.
---

# Database Schema

Diseña y gestiona schemas de base de datos usando Prisma ORM sobre Supabase PostgreSQL.

## When to Use

- Cuando se necesita crear un nuevo modelo de datos
- Para modificar esquemas existentes
- Al optimizar queries o agregar índices
- Para crear migraciones de base de datos

## Instructions

### Schema Design Process

1. **Understand Requirements**
   - Identificar qué datos necesitan almacenarse
   - Definir relaciones entre entidades (1:1, 1:N, N:M)
   - Identificar campos requeridos vs opcionales

2. **Design Prisma Schema**
   ```prisma
   model Challenge {
     id          String   @id @default(cuid())
     title       String
     scenario    String   @db.Text
     creatorId   String
     creator     User     @relation(fields: [creatorId], references: [id])
     questions   Question[]
     createdAt   DateTime @default(now())
     updatedAt   DateTime @updatedAt
     
     @@index([creatorId])
     @@index([status, createdAt(sort: Desc)])
   }
   ```

3. **Add Indexes**
   - Índices en foreign keys (siempre)
   - Índices compuestos para queries comunes
   - Índices en campos frecuentemente consultados

4. **Create Migration**
   ```bash
   npx prisma migrate dev --name add_challenge_indexes
   ```

5. **Generate Prisma Client**
   ```bash
   npx prisma generate
   ```

### Best Practices

- **Normalization**: Normalizar para integridad de datos
- **Denormalization**: Desnormalizar estratégicamente para performance
- **Indexes**: Siempre indexar foreign keys y campos de búsqueda frecuente
- **Soft Deletes**: Usar soft deletes para contenido generado por usuarios
- **Backward Compatibility**: Asegurar que migraciones sean reversibles

### Query Optimization

- Usar `select` en lugar de `include` cuando sea posible
- Evitar N+1 queries usando batch queries
- Implementar paginación para listas grandes
- Usar transacciones para operaciones multi-tabla

### Dependencies

- **None**: Es un agente primario
- **Provides to**: Todos los agentes que necesitan acceso a datos

### Tools

- Prisma ORM
- Supabase PostgreSQL
- Prisma Migrate
- Prisma Studio

### Error Handling

- Validar schemas antes de crear migraciones
- Probar migraciones en desarrollo primero
- Tener estrategia de rollback preparada
- Verificar que migraciones no rompan datos existentes
