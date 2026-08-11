import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminInputField, AdminTextareaField } from '../../components/admin/AdminField';
import { apiGet, apiPost, getAdminToken } from '../../lib/api';
import AdminActionButton from '../../components/admin/AdminActionButton';
import {
  adminCard,
  adminSectionTitle,
  adminSettingsDangerField,
  adminSettingsField,
  adminSettingsTextarea,
} from '../../lib/styles';

function SettingsSection({ title, className, titleClassName, children }: {
  title: string;
  className?: string;
  titleClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <h3 className={titleClassName ?? adminSectionTitle}>{title}</h3>
      {children}
    </div>
  );
}

export default function AdminSettings() {
  const [activeLang, setActiveLang] = useState<'en' | 'uz' | 'ru'>('en');
  const [settings, setSettings] = useState<Record<string, string>>({
    heroName: 'Ozodbek',
    heroGreeting_en: "Hi, I'm",
    heroGreeting_uz: "Salom, men",
    heroGreeting_ru: "Привет, я",
    heroRole_en: 'Full-Stack Developer',
    heroRole_uz: 'Full-Stack Dasturchi',
    heroRole_ru: 'Full-Stack Разработчик',
    heroDescription_en: 'I build scalable web applications and craft beautiful digital experiences.',
    heroDescription_uz: 'Men kengaytiriladigan veb-ilovalarni yarataman va ajoyib raqamli tajribalarni taqdim etaman.',
    heroDescription_ru: 'Я создаю масштабируемые веб-приложения и красивые цифровые интерфейсы.',
    aboutTitle_en: 'About Me',
    aboutTitle_uz: 'Men Haqimda',
    aboutTitle_ru: 'Обо мне',
    aboutSubtitle_en: 'A brief look into my background and what drives me.',
    aboutSubtitle_uz: 'Mening tajribam va maqsadlarim haqida qisqacha ma\'lumot.',
    aboutSubtitle_ru: 'Краткий обзор моего опыта и того, что меня вдохновляет.',
    aboutDescription1_en: 'I am a passionate software engineer with a strong foundation in both front-end and back-end development. I love solving complex problems and turning ideas into reality through code.',
    aboutDescription1_uz: 'Men front-end va back-end dasturlashda kuchli poydevorga ega bo\'lgan ishtiyoqli dasturiy ta\'minot muhandisiman. Murakkab muammolarni hal qilishni va g\'oyalarni kod orqali haqiqatga aylantirishni yaxshi ko\'raman.',
    aboutDescription1_ru: 'Я страстный инженер-программист с прочным фундаментом как во фронтенд, так и в бэкенд разработке. Я люблю решать сложные задачи и воплощать идеи в реальность с помощью кода.',
    aboutDescription2_en: 'My journey in tech started with a curiosity for how things work on the web. Over the years, I\'ve honed my skills in modern JavaScript frameworks, server-side technologies, and database management.',
    aboutDescription2_uz: 'Texnologiyadagi sayohatim vebda narsalar qanday ishlashiga bo\'lgan qiziqishdan boshlangan. Yillar davomida men zamonaviy JavaScript freymvorklari, server texnologiyalari va ma\'lumotlar bazalarini boshqarish bo\'yicha o\'z mahoratimni oshirdim.',
    aboutDescription2_ru: 'Мой путь в технологиях начался с любопытства к тому, как все работает в интернете. За годы я отточил свои навыки в современных JavaScript фреймворках, серверных технологиях и управлении базами данных.',
    experienceYears: '3+',
    projectsCompleted: '20+',
    happyClients: '15+',
    footerText_en: 'All systems operational.',
    footerText_uz: 'Barcha tizimlar ishlamoqda.',
    footerText_ru: 'Все системы работают нормально.',
    telegramBotToken: '',
    telegramAdminId: '',
    smtpUser: 'ozodbekahmedov12007@gmail.com',
    smtpPass: 'tvliaxtwevnhakkq',
    resendApiKey: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTestingBot, setIsTestingBot] = useState(false);
  const [adminCreds, setAdminCreds] = useState({ email: '', password: '' });
  const [isUpdatingCreds, setIsUpdatingCreds] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await apiGet<Record<string, string>>('/api/settings');
        if (Object.keys(data).length > 0) {
          setSettings(prev => ({ ...prev, ...data }));
        }

        // Also fetch current admin email
        const token = getAdminToken();
        if (token) {
          const payload = JSON.parse(atob(token.split('.')[1]));
          setAdminCreds(prev => ({ ...prev, email: payload.email }));
        }
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiPost('/api/settings', settings, { auth: true });
      alert('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestBot = async () => {
    setIsTestingBot(true);
    try {
      await apiPost('/api/test-bot', undefined, { auth: true });
      alert('Sinov xabari yuborildi! Telegram botingizni tekshiring.');
    } catch (error) {
      console.error('Error testing bot:', error);
      alert(`Xatolik: ${(error as Error).message}`);
    } finally {
      setIsTestingBot(false);
    }
  };

  const handleUpdateCreds = async () => {
    if (!adminCreds.email) return alert('Email is required');
    
    setIsUpdatingCreds(true);
    try {
      await apiPost('/api/admin/update-credentials', adminCreds, { auth: true });
      alert('Admin credentials updated! Please log in again if you changed your email.');
      if (adminCreds.password) {
        setAdminCreds(prev => ({ ...prev, password: '' }));
      }
    } catch (error) {
      alert(`Failed: ${(error as Error).message}`);
    } finally {
      setIsUpdatingCreds(false);
    }
  };

  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;
  }

  const langLabel = (label: string) => `${label} (${activeLang.toUpperCase()})`;

  const settingInput = (
    label: string,
    name: string,
    props: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className' | 'name' | 'value' | 'onChange'> = {},
    fieldProps: { className?: string; inputClassName?: string } = {}
  ) => (
    <AdminInputField
      label={label}
      type="text"
      {...props}
      name={name}
      value={settings[name] ?? ''}
      onChange={handleChange}
      inputClassName={fieldProps.inputClassName ?? adminSettingsField}
      className={fieldProps.className}
    />
  );

  const settingTextarea = (label: string, name: string, rows: number, className?: string) => (
    <AdminTextareaField
      label={label}
      rows={rows}
      name={name}
      value={settings[name] ?? ''}
      onChange={handleChange}
      textareaClassName={adminSettingsTextarea}
      className={className}
    />
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-gray-900">Portfolio Settings</h2>
          <div className="flex gap-2">
            {(['en', 'uz', 'ru'] as const).map(lang => (
              <button
                key={lang}
                onClick={() => setActiveLang(lang)}
                className={`px-3 py-1 text-xs font-bold rounded-full transition-colors ${activeLang === lang ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <AdminActionButton
          label="Save Changes"
          busyLabel="Saving..."
          busy={isSaving}
          onClick={handleSave}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
        />
      </div>

      <div className={adminCard}>
        <form className="space-y-8">

          <SettingsSection title="Hero Section">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {settingInput('Name', 'heroName')}
              {settingInput(langLabel('Greeting'), `heroGreeting_${activeLang}`)}
              {settingInput(langLabel('Role'), `heroRole_${activeLang}`)}
              {settingTextarea(langLabel('Description'), `heroDescription_${activeLang}`, 2, 'md:col-span-2')}
            </div>
          </SettingsSection>

          <SettingsSection title="About Section">
            <div className="grid grid-cols-1 gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {settingInput(langLabel('Title'), `aboutTitle_${activeLang}`)}
                {settingInput(langLabel('Subtitle'), `aboutSubtitle_${activeLang}`)}
              </div>
              {settingTextarea(langLabel('Description Paragraph 1'), `aboutDescription1_${activeLang}`, 3)}
              {settingTextarea(langLabel('Description Paragraph 2'), `aboutDescription2_${activeLang}`, 3)}
            </div>
          </SettingsSection>

          <SettingsSection title="Statistics">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {settingInput('Years Experience', 'experienceYears')}
              {settingInput('Projects Completed', 'projectsCompleted')}
              {settingInput('Happy Clients', 'happyClients')}
            </div>
          </SettingsSection>

          <SettingsSection title="Footer">
            {settingInput(langLabel('Footer Text'), `footerText_${activeLang}`)}
          </SettingsSection>

          <SettingsSection title="Telegram Bot Settings">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {settingInput('Bot Token', 'telegramBotToken', { type: 'password', placeholder: 'Enter bot token' })}
              {settingInput('Admin ID', 'telegramAdminId', { placeholder: 'Enter admin chat ID' })}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <p className="text-xs text-gray-500 italic">* Changes to bot settings require a server restart to take full effect.</p>
              <AdminActionButton
                label="Test Bot Connection"
                busyLabel="Testing..."
                busy={isTestingBot}
                disabled={!settings.telegramBotToken}
                onClick={handleTestBot}
                iconSize={16}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium disabled:opacity-50"
              />
            </div>
          </SettingsSection>

          <SettingsSection title="Email (SMTP) Settings">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {settingInput('SMTP Email', 'smtpUser', { type: 'email', placeholder: 'Enter Gmail address' })}
              {settingInput('App Password', 'smtpPass', { type: 'password', placeholder: 'Enter Google App Password' })}
            </div>
            <p className="mt-2 text-xs text-gray-500 italic">* Used for sending replies from the Telegram bot to users via email.</p>
          </SettingsSection>

          <SettingsSection title="Resend API (Alternative to SMTP)">
            <div className="grid grid-cols-1 gap-6">
              <div>
                {settingInput('Resend API Key', 'resendApiKey', { type: 'password', placeholder: 're_...' })}
                <p className="mt-2 text-xs text-gray-500">
                  Resend is a more reliable alternative to Gmail SMTP. You can get a free API key at <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">resend.com</a>.
                </p>
              </div>
            </div>
          </SettingsSection>

          <SettingsSection
            title="Security (Admin Access)"
            className="pt-8 border-t border-gray-100"
            titleClassName="text-lg font-bold text-red-600 border-b border-red-100 pb-2 mb-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <AdminInputField
                label="Admin Email"
                type="email"
                value={adminCreds.email}
                onChange={e => setAdminCreds({ ...adminCreds, email: e.target.value })}
                inputClassName={adminSettingsDangerField}
              />
              <AdminInputField
                label="New Password (leave blank to keep current)"
                type="password"
                value={adminCreds.password}
                onChange={e => setAdminCreds({ ...adminCreds, password: e.target.value })}
                placeholder="Min 6 characters"
                inputClassName={adminSettingsDangerField}
              />
            </div>
            <div className="mt-4 flex justify-end">
              <AdminActionButton
                label="Update Admin Credentials"
                busyLabel="Updating..."
                busy={isUpdatingCreds}
                onClick={handleUpdateCreds}
                iconSize={16}
                className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-bold disabled:opacity-50 shadow-sm"
              />
            </div>
          </SettingsSection>

        </form>
      </div>
    </div>
  );
}
