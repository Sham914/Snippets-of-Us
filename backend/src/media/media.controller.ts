import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Redirect, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { Sess, type Session } from '../common/session.js';
import { parse } from '../common/validate.js';
import { MAX_FILES_PER_UPLOAD, MediaService } from './media.service.js';

const uploadSchema = z.object({
  files: z
    .array(z.object({ name: z.string().min(1), type: z.string().max(100).default(''), size: z.number().int().positive() }))
    .min(1, 'Choose at least one file to upload.')
    .max(MAX_FILES_PER_UPLOAD, `You can upload up to ${MAX_FILES_PER_UPLOAD} files at a time.`),
});
const completeSchema = z.object({ mediaIds: z.array(z.uuid()).max(MAX_FILES_PER_UPLOAD) });

@Controller('rooms/:slug/pots/:potSlug')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Get()
  get(@Sess() s: Session, @Param('slug') slug: string, @Param('potSlug') potSlug: string) {
    return this.media.getPot(s, slug, potSlug);
  }

  @Post('uploads')
  createUpload(@Sess() s: Session, @Param('slug') slug: string, @Param('potSlug') potSlug: string, @Body() body: unknown) {
    return this.media.createUpload(s, slug, potSlug, parse(uploadSchema, body).files);
  }

  @Post('uploads/:batchId/complete')
  complete(
    @Sess() s: Session, @Param('slug') slug: string, @Param('potSlug') potSlug: string,
    @Param('batchId', ParseUUIDPipe) batchId: string, @Body() body: unknown,
  ) {
    return this.media.completeUpload(s, slug, potSlug, batchId, parse(completeSchema, body).mediaIds);
  }

  @Get('media/:mediaId/download')
  @Redirect()
  async download(@Sess() s: Session, @Param('slug') slug: string, @Param('potSlug') potSlug: string, @Param('mediaId', ParseUUIDPipe) id: string) {
    return { url: await this.media.downloadUrl(s, slug, potSlug, id), statusCode: 302 };
  }

  /** ?ids=a,b,c downloads just those files; no ids downloads the whole pot. */
  @Get('zip')
  async zip(
    @Sess() s: Session, @Param('slug') slug: string, @Param('potSlug') potSlug: string,
    @Query('ids') idsParam: string | undefined, @Res() res: Response,
  ) {
    let ids: string[] | null = null;
    if (idsParam) {
      ids = idsParam.split(',').filter(Boolean);
      if (ids.length > 500 || !ids.every((i) => z.uuid().safeParse(i).success)) {
        throw new BadRequestException('Select up to 500 files, or download the whole memory pot.');
      }
    }
    await this.media.zip(s, slug, potSlug, ids, res);
  }
}
