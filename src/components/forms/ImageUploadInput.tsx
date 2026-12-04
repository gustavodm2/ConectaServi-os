import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { validateImageFile } from '@/services/storageService';
import styles from './ImageUploadInput.module.css';

interface ImageUploadInputProps {
  label: string;
  hint?: string;
  multiple?: boolean;
  disabled?: boolean;
  onSelectFiles: (files: File[]) => Promise<void> | void;
}

export function ImageUploadInput({
  label,
  hint = 'JPG, PNG ou WebP até 5 MB',
  multiple = false,
  disabled = false,
  onSelectFiles,
}: ImageUploadInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    for (const file of files) {
      const validationError = validateImageFile(file);
      if (validationError) {
        setError(validationError);
        event.target.value = '';
        return;
      }
    }

    setUploading(true);
    try {
      await onSelectFiles(files);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao enviar imagem.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  return (
    <div className={styles.wrapper}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        className="sr-only"
        onChange={(e) => void handleChange(e)}
        disabled={disabled || uploading}
      />

      <button
        type="button"
        className={styles.trigger}
        onClick={() => inputRef.current?.click()}
        disabled={disabled || uploading}
      >
        {uploading ? (
          <Loader2 size={18} className={styles.spin} aria-hidden="true" />
        ) : (
          <ImagePlus size={18} aria-hidden="true" />
        )}
        <span>{uploading ? 'Enviando...' : label}</span>
      </button>

      {hint && <span className={styles.hint}>{hint}</span>}
      {error && (
        <span role="alert" className={styles.error}>
          {error}
        </span>
      )}
    </div>
  );
}
