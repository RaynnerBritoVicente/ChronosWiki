import { Controller, Post, Get, Body, HttpCode, HttpStatus } from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { AuthService } from '../application/auth.service'
import { RegisterDto } from '../application/dto/register.dto'
import { LoginDto } from '../application/dto/login.dto'
import { Public } from '../../../common/decorators/public.decorator'
import { CurrentUser, RequestUser } from '../../../common/decorators/current-user.decorator'

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Registrar novo usuário', description: 'Cria conta e retorna JWT de acesso imediato.' })
  @ApiResponse({ status: 201, description: 'Usuário criado. Retorna `{ accessToken, userId }`.' })
  @ApiResponse({ status: 409, description: 'Email já cadastrado.' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto)
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Autenticar usuário' })
  @ApiResponse({ status: 200, description: 'Login bem-sucedido. Retorna `{ accessToken, userId }`.' })
  @ApiResponse({ status: 401, description: 'Credenciais inválidas.' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto)
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Dados do usuário autenticado', description: 'Retorna perfil do usuário extraído do JWT.' })
  @ApiResponse({ status: 200, description: 'Dados do usuário com perfil.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  me(@CurrentUser() user: RequestUser) {
    return this.authService.me(user.id)
  }
}
