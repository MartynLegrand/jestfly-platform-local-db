// Versão simplificada do cliente Prisma para testes
import { PrismaClient } from '@prisma/client'

// Criar cliente Prisma sem configurações avançadas
const prisma = new PrismaClient()

export default prisma