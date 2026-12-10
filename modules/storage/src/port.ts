import { InjectionToken } from "@workspace/module-kit"

export interface StoragePort {
  putObject(
    key: string,
    body: Uint8Array | string,
    contentType?: string
  ): Promise<void>
  getSignedGetUrl(key: string, expiresInSeconds?: number): Promise<string>
  deleteObject(key: string): Promise<void>
}

export type S3StorageOptions = {
  endpoint?: string
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  forcePathStyle?: boolean
}

export const StorageToken = new InjectionToken<StoragePort>("StoragePort")
