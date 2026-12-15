import {
    IsString,
    IsNumber,
    IsBoolean,
    IsUrl,
    MinLength,
    Min,
} from 'class-validator';

export class CreateSharkDto {
    @IsString()
    @MinLength(2)
    name: string;

    @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
    image: string;

    @IsNumber()
    @Min(1)
    size: number;

    @IsString()
    habitat: string;

    @IsString()
    food: string;

    @IsString()
    @MinLength(5)
    uniqueFact: string;

    @IsBoolean()
    isFavorite: boolean;
}