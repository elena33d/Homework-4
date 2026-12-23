import { ApiProperty } from '@nestjs/swagger';
export class ShowingListItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() filmTitle!: string;
  @ApiProperty() hallName!: string;
  @ApiProperty() startsAt!: Date;
  @ApiProperty() price!: number;
}
export class ShowingsPageResponseDto {
  @ApiProperty({ type: [ShowingListItemDto] }) items!: ShowingListItemDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}
