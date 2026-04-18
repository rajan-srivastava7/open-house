import { s3Client } from '@/lib/s3';
import { DeleteObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { AWS_REGION, AWS_S3_BUCKET_NAME  } from './constants';


export function getS3Url(s3Key) {
  return `https://${AWS_S3_BUCKET_NAME}.s3.${AWS_REGION}.amazonaws.com/${s3Key}`;
}

export function getImageUrls(imageS3Keys) {
  return imageS3Keys.map(key => getS3Url(key));
}

export function getVideoUrl(videoS3Key) {
  return videoS3Key ? getS3Url(videoS3Key) : null;
}

export async function deleteS3File(key) {
  if (!key)
    return;
  
  try {
    const deleteCommand = new DeleteObjectCommand({
      Bucket: AWS_S3_BUCKET_NAME,
      Key: key,
    });
    await s3Client.send(deleteCommand);
  } catch (error) {
    console.error(`Failed to delete orphaned S3 file: ${key}`, error);
  }
}


export async function deleteS3Files(imageKeys, videoKey) {
  const keysToDelete = [];
  if (imageKeys && imageKeys.length > 0) {
    imageKeys.forEach(key => keysToDelete.push({ Key: key }));
  }
  if (videoKey) {
    keysToDelete.push({ Key: videoKey });
  }

  if (keysToDelete.length === 0) return;

  try {
    const deleteCommand = new DeleteObjectsCommand({
      Bucket: AWS_S3_BUCKET_NAME,
      Delete: {
        Objects: keysToDelete,
        Quiet: false,
      },
    });
    const result = await s3Client.send(deleteCommand);
    if (result.Errors && result.Errors.length > 0) {
        console.error('Errors occurred during S3 batch delete:', result.Errors);
    } else {
        console.log('Successfully deleted orphaned S3 files.');
    }
  } catch (error) {
    console.error('Failed to execute S3 batch delete command:', error);
  }
}