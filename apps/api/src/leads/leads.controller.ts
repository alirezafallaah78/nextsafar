import { Controller, Post, Body } from '@nestjs/common';
import { LeadsService } from './leads.service';
import { createLeadSchema, CreateLeadDto } from './dto/create-lead.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  create(@Body(new ZodValidationPipe(createLeadSchema)) dto: CreateLeadDto) {
    return this.leadsService.createPublic(dto);
  }
}
