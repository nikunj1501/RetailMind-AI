import { cn } from '../../utils/utils';

export default function UserAvatar({ user, className }) {
  return (
    <div
      className={cn(
        'rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary overflow-hidden shrink-0',
        className
      )}
    >
      {user?.avatarUrl ? (
        <img
          src={user.avatarUrl}
          alt={`${user?.name || 'User'} profile photo`}
          className="w-full h-full object-cover"
        />
      ) : (
        (user?.name || 'U').charAt(0).toUpperCase()
      )}
    </div>
  );
}
