import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ExtractSharkDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Catatan hiu harus berupa teks.' })
  @IsNotEmpty({ message: 'Catatan hiu tidak boleh kosong.' })
  @MinLength(10, {
    message: 'Catatan hiu minimal 10 karakter agar AI dapat mengekstrak draf.',
  })
  @MaxLength(1000, {
    message: 'Catatan hiu maksimal 1000 karakter.',
  })
  note: string;
}
