import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);

const userId = 'f5df43f3-97da-4939-a08a-81e5bcea4c15';
const newPassword = 'Routine2026!';

const { data, error } = await supabase.auth.admin.updateUserById(userId, { password: newPassword });

if (error) {
  console.error('비밀번호 변경 실패:', error.message);
  process.exit(1);
}

console.log('비밀번호 변경 성공:', data.user.email);
