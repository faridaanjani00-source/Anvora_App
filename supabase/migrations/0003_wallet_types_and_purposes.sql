-- Expand wallet classifications without changing existing wallet records.
alter type public.wallet_type add value if not exists 'savings';
alter type public.wallet_purpose add value if not exists 'personal';
alter type public.wallet_purpose add value if not exists 'other';
