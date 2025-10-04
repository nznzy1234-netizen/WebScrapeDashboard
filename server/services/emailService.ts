import nodemailer from 'nodemailer';
import { SMTPConfig } from '@shared/schema';

export interface EmailData {
  to: string;
  subject: string;
  content: string;
  images: string[];
  smtpConfig: SMTPConfig;
}

export async function sendEmailToBlogger(emailData: EmailData): Promise<void> {
  const { to, subject, content, images, smtpConfig } = emailData;

  const transporter = nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    auth: {
      user: smtpConfig.user,
      pass: smtpConfig.pass,
    },
  });

  // Verify SMTP connection
  await transporter.verify();

  const attachments = [];
  
  // Download and attach images if any
  for (let i = 0; i < Math.min(images.length, 10); i++) { // Limit to 10 images
    const imageUrl = images[i];
    try {
      const response = await fetch(imageUrl);
      if (response.ok) {
        const buffer = Buffer.from(await response.arrayBuffer());
        const filename = `image-${i + 1}.${getImageExtension(imageUrl)}`;
        
        attachments.push({
          filename,
          content: buffer,
          contentType: response.headers.get('content-type') || 'image/jpeg',
        });
      }
    } catch (error) {
      console.error(`Failed to download image ${imageUrl}:`, error);
    }
  }

  const mailOptions = {
    from: smtpConfig.fromName ? 
      `"${smtpConfig.fromName}" <${smtpConfig.user}>` : 
      smtpConfig.user,
    to,
    subject,
    html: content,
    attachments,
  };

  await transporter.sendMail(mailOptions);
}

function getImageExtension(url: string): string {
  const ext = url.split('.').pop()?.split('?')[0]?.toLowerCase();
  const validExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
  return validExts.includes(ext || '') ? ext || 'jpg' : 'jpg';
}

export async function testSMTPConnection(smtpConfig: SMTPConfig): Promise<boolean> {
  try {
    const transporter = nodemailer.createTransport({
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure,
      auth: {
        user: smtpConfig.user,
        pass: smtpConfig.pass,
      },
    });

    await transporter.verify();
    return true;
  } catch (error) {
    console.error('SMTP connection test failed:', error);
    return false;
  }
}
