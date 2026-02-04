import { IsString, IsNotEmpty, IsNumber, Min, Max } from 'class-validator';

export class ConsultHoroscopeDto {
  @IsNumber()
  @Min(1)
  @Max(31)
  day: number;

  @IsNumber()
  @Min(1)
  @Max(12)
  month: number;

  @IsNumber()
  year: number;

  @IsNumber()
  @Min(0)
  @Max(23)
  hour: number;

  @IsString()
  @IsNotEmpty()
  topic: string; // 'work', 'love', 'daily', etc.
}
