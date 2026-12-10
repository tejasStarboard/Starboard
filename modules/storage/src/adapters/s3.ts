import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

import type { S3StorageOptions, StoragePort } from "../port"

/** Injectable S3 operations for tests / alternate backends. */
export interface ObjectStoreClient {
  putObject(
    key: string,
    body: Uint8Array | string,
    contentType?: string
  ): Promise<void>
  getSignedGetUrl(key: string, expiresInSeconds?: number): Promise<string>
  deleteObject(key: string): Promise<void>
}

export class S3ObjectStoreClient implements ObjectStoreClient {
  readonly #client: S3Client
  readonly #bucket: string

  constructor(options: S3StorageOptions) {
    this.#bucket = options.bucket
    this.#client = new S3Client({
      region: options.region,
      endpoint: options.endpoint,
      forcePathStyle: options.forcePathStyle ?? Boolean(options.endpoint),
      credentials: {
        accessKeyId: options.accessKeyId,
        secretAccessKey: options.secretAccessKey,
      },
    })
  }

  async putObject(
    key: string,
    body: Uint8Array | string,
    contentType?: string
  ): Promise<void> {
    await this.#client.send(
      new PutObjectCommand({
        Bucket: this.#bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      })
    )
  }

  getSignedGetUrl(key: string, expiresInSeconds = 3600): Promise<string> {
    return getSignedUrl(
      this.#client,
      new GetObjectCommand({ Bucket: this.#bucket, Key: key }),
      { expiresIn: expiresInSeconds }
    )
  }

  async deleteObject(key: string): Promise<void> {
    await this.#client.send(
      new DeleteObjectCommand({ Bucket: this.#bucket, Key: key })
    )
  }
}

export class S3StorageAdapter implements StoragePort {
  constructor(private readonly client: ObjectStoreClient) {}

  static fromOptions(options: S3StorageOptions): S3StorageAdapter {
    return new S3StorageAdapter(new S3ObjectStoreClient(options))
  }

  putObject(
    key: string,
    body: Uint8Array | string,
    contentType?: string
  ): Promise<void> {
    return this.client.putObject(key, body, contentType)
  }

  getSignedGetUrl(key: string, expiresInSeconds?: number): Promise<string> {
    return this.client.getSignedGetUrl(key, expiresInSeconds)
  }

  deleteObject(key: string): Promise<void> {
    return this.client.deleteObject(key)
  }
}
