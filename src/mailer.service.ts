import { Injectable, Logger } from '@nestjs/common';
import sgMail from '@sendgrid/mail';
import { MailDataRequired } from '@sendgrid/mail';

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);

  constructor() {
    const apiKey = process.env.SENDGRID_API_KEY;
    if (!apiKey) {
      throw new Error('SENDGRID_API_KEY is not defined');
    }
    sgMail.setApiKey(apiKey);
  }

  async sendEmail({
    to,
    from,
    subject,
    text,
    html,
  }: {
    to: string;
    from: string;
    subject: string;
    text: string;
    html: string;
  }): Promise<void> {
    const msg: MailDataRequired = {
      to,
      from,
      subject,
      text,
      html,
    };

    try {
      const response = await sgMail.send(msg);
      this.logger.log(`Email envoyé: ${response[0].statusCode}`);
    } catch (error) {
      this.logger.error('Erreur envoi email', error);
      throw error;
    }
  }

  async sendCreatedAccountEmail({
    recipientEmail,
    firstname,
  }: {
    recipientEmail: string;
    firstname: string;
  }): Promise<void> {
    const fromEmail = process.env.SENDGRID_FROM_EMAIL;
    if (!fromEmail) {
      throw new Error('SENDGRID_FROM_EMAIL is not defined');
    }

    await this.sendEmail({
      to: recipientEmail,
      from: fromEmail,
      subject: 'Bienvenue ! Votre compte a été créé',
      text: `Bonjour ${firstname},\n\nVotre compte a été créé avec succès !`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px;">
          <h2>Bienvenue ${firstname} ! 🎉</h2>
          <p>Votre compte a été créé avec succès.</p>
          <p>Vous pouvez maintenant vous connecter.</p>
        </div>
      `,
    });
  }
}