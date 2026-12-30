import { PartialType } from '@nestjs/mapped-types';
import { CreateSharkDto } from './create-shark.dto.js';

export class UpdateSharkDto extends PartialType(CreateSharkDto) {}
