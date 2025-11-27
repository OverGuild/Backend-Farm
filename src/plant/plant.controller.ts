import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PlantService } from './plant.service';
import { PlantSeedDto, WaterPlantDto, InteractPlantDto } from './dto';

@ApiTags('Plant')
@ApiBearerAuth('JWT-auth')
@Controller('plant')
@UseGuards(JwtAuthGuard)
export class PlantController {
  constructor(private readonly plantService: PlantService) {}

  @Post('plant')
  @ApiOperation({ summary: 'Plant a seed on land' })
  plant(@CurrentUser() user: any, @Body() dto: PlantSeedDto) {
    return this.plantService.plantSeed(user.sub, dto.landId, dto.seedType);
  }

  @Patch(':id/water')
  @ApiOperation({ summary: 'Water a plant (self or friend)' })
  water(@Param('id') plantId: string, @CurrentUser() user: any) {
    return this.plantService.waterPlant(plantId, user.sub);
  }

  @Patch(':id/interact')
  @ApiOperation({ summary: 'Interact with plant (visit/social)' })
  interact(
    @Param('id') plantId: string,
    @CurrentUser() user: any,
    @Body() dto: InteractPlantDto,
  ) {
    return this.plantService.interactPlant(plantId, user.sub, dto.action);
  }

  @Post(':id/harvest')
  @ApiOperation({ summary: 'Harvest fruit from plant' })
  harvest(@Param('id') plantId: string, @CurrentUser() user: any) {
    return this.plantService.harvestPlant(plantId, user.sub);
  }
}