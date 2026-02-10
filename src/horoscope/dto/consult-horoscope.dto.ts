import { IsString, IsNotEmpty, IsNumber, Min, Max } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ConsultHoroscopeDto {
  @ApiProperty({ example: 15, description: "Day of birth" })
  @IsNumber()
  @Min(1)
  @Max(31)
  day: number;

  @ApiProperty({ example: 8, description: "Month of birth" })
  @IsNumber()
  @Min(1)
  @Max(12)
  month: number;

  @ApiProperty({ example: 1995, description: "Year of birth" })
  @IsNumber()
  year: number;

  @ApiProperty({ example: 14, description: "Hour of birth (0-23)" })
  @IsNumber()
  @Min(0)
  @Max(23)
  hour: number;

  @ApiProperty({
    example: "work",
    description: "Topic to consult (daily, love, work, wealth, health)",
  })
  @IsString()
  @IsNotEmpty()
  topic: string; // 'work', 'love', 'daily', etc.
}
