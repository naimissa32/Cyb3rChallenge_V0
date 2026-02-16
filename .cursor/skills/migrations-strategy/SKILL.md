---
name: migrations-strategy
description: Gestionar migraciones de base de datos, planear rollbacks, zero-downtime deployments. Usar cuando se necesite modificar schema de base de datos.
---

# Migrations Strategy

Gestiona migraciones de base de datos de forma segura con estrategias de rollback y zero-downtime deployments.

## When to Use

- Al crear o modificar modelos de Prisma
- Cuando se necesitan cambios en schema
- Para agregar o modificar índices
- Al planear deployments de producción

## Instructions

### Migration Process

1. **Plan Migration**
   - Identificar cambios necesarios
   - Verificar backward compatibility
   - Planear estrategia de rollback
   - Considerar impacto en datos existentes

2. **Create Migration**
   ```bash
   npx prisma migrate dev --name descriptive_name
   ```

3. **Review Migration**
   - Verificar SQL generado
   - Asegurar que no rompa datos existentes
   - Verificar índices y constraints

4. **Test Migration**
   - Probar en desarrollo primero
   - Verificar que datos existentes no se afecten
   - Probar rollback si es necesario

5. **Apply Migration**
   ```bash
   npx prisma migrate deploy
   ```

### Best Practices

- **Backward Compatibility**: Asegurar que cambios no rompan código existente
- **Reversible**: Hacer migraciones reversibles cuando sea posible
- **Zero-Downtime**: Planear para deployments sin downtime
- **Data Safety**: Nunca perder datos en migraciones
- **Version Control**: Versionar todas las migraciones

### Rollback Strategy

- Mantener migraciones reversibles
- Probar rollback en desarrollo
- Tener backup de datos antes de migraciones críticas
- Documentar proceso de rollback

### Dependencies

- **Requires**: `@database-schema` (para diseñar cambios)
- **Used by**: `database-specialist`

### Tools

- Prisma Migrate
- Database versioning
- Backup tools

### Error Handling

- Validar migraciones antes de aplicar
- Tener estrategia de rollback preparada
- Probar en staging antes de producción
- Monitorear después de aplicar migraciones
