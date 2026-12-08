import { Input } from '@/components/Input';
import { Box, Button } from '@mui/material';

type ProfileFieldProps = {
  label: string;
  name?: string;
  value: string;
  onChange?: (value: string) => void;
  type?: 'text' | 'email';
  autoComplete?: string;
  required?: boolean;
  readOnly?: boolean;
  errorText?: string;
  helperText?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
};

export function ProfileField({
  label,
  name,
  value,
  onChange,
  type = 'text',
  autoComplete,
  required = false,
  readOnly = false,
  errorText,
  helperText,
  action,
}: ProfileFieldProps) {
  return (
    <Box>
      <Input
        label={label}
        labelPlacement='above'
        size='medium'
        name={name}
        type={type}
        value={value}
        onChange={onChange ?? (() => undefined)}
        autoComplete={autoComplete}
        required={required}
        readOnly={readOnly}
        errorText={errorText}
        helperText={helperText}
        sx={{
          '& .MuiOutlinedInput-root': {
            minHeight: 44,
            borderRadius: '4px',
            bgcolor: readOnly ? 'profileField.background' : 'background.paper',
            fontSize: '16px',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: readOnly ? 'profileField.border' : undefined,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: readOnly ? 'profileField.border' : undefined,
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: readOnly ? 'profileField.border' : undefined,
            },
            '& .MuiInputBase-input': {
              cursor: readOnly ? 'default' : 'text',
              caretColor: readOnly ? 'transparent' : undefined,
              userSelect: readOnly ? 'text' : undefined,
              WebkitUserSelect: readOnly ? 'text' : undefined,
            },
          },
          '& .MuiOutlinedInput-input': {
            padding: '10px 14px',
            fontSize: '16px',
          },
        }}
      />

      {action && (
        <Button
          type='button'
          variant='text'
          onClick={action.onClick}
          sx={{
            mt: 0.5,
            p: 0,
            minWidth: 0,
            justifyContent: 'flex-start',
            fontSize: '16px',
            fontWeight: 400,
            lineHeight: '24px',
            '&:hover': {
              bgcolor: 'transparent',
              textDecoration: 'underline',
            },
          }}
        >
          {action.label}
        </Button>
      )}
    </Box>
  );
}
