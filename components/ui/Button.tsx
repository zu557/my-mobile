import { ActivityIndicator, Pressable, Text, ViewStyle } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';

interface ButtonProps {
  onPress: () => void;
  title: string;
  variant?: ButtonVariant;
  isLoading?: boolean;
  disabled?: boolean;
  className?: string;
  testID?: string;
}

export function Button({
  onPress,
  title,
  variant = 'primary',
  isLoading = false,
  disabled = false,
  className = '',
  testID,
}: ButtonProps) {
  const baseClasses = 'flex-row items-center justify-center rounded-2xl px-4 py-4';
  
  const variantClasses = {
    primary: 'bg-teal-700 active:bg-teal-800',
    secondary: 'bg-stone-200 active:bg-stone-300',
    outline: 'border border-stone-300 bg-transparent active:bg-stone-50',
    ghost: 'bg-transparent active:bg-stone-100',
  };

  const textClasses = {
    primary: 'text-white',
    secondary: 'text-stone-900',
    outline: 'text-stone-900',
    ghost: 'text-stone-700',
  };

  const isDisabled = disabled || isLoading;

  return (
    <Pressable
      testID={testID}
      disabled={isDisabled}
      onPress={onPress}
      className={`${baseClasses} ${variantClasses[variant]} ${isDisabled ? 'opacity-50' : ''} ${className}`}
    >
      {isLoading ? (
        <ActivityIndicator color={variant === 'primary' ? 'white' : '#1c1917'} className="mr-2" />
      ) : null}
      <Text className={`font-semibold text-center ${textClasses[variant]}`}>{title}</Text>
    </Pressable>
  );
}
