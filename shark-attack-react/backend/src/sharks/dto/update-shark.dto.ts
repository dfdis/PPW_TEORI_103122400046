import { PartialType } from '@nestjs/mapped-types';
import { CreateSharkDto } from './create-shark.dto';

export class UpdateSharkDto extends PartialType(CreateSharkDto) {}
