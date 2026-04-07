import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Manual .env parsing
const envPath = path.resolve(process.cwd(), '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) envVars[key.trim()] = value.trim();
});

const supabaseUrl = envVars.VITE_SUPABASE_URL || 'http://127.0.0.1:54321';
// Usaremos la service_role key para poder crear usuarios sin confirmación de email
const serviceRoleKey = 'sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz'; 

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createAdminUser() {
  const email = 'admin@test.com';
  const password = 'password123';
  const nombre = 'Admin Local';
  const rol = 'ADMIN';

  console.log(`--- Creando usuario: ${email} ---`);

  // 1. Crear usuario en auth.users
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nombre, rol }
  });

  if (authError) {
    if (authError.message.includes('already registered')) {
      console.log('El usuario ya existe en auth.users. Buscando ID...');
      // Intentar obtener el ID si ya existe
      const { data: existingUsers } = await supabase.auth.admin.listUsers();
      const user = existingUsers.users.find(u => u.email === email);
      if (user) {
        await createProfile(user.id, nombre, email, rol);
      }
    } else {
      console.error('Error al crear usuario en auth.users:', authError.message);
    }
  } else {
    console.log('Usuario creado exitosamente en auth.users.');
    await createProfile(authData.user.id, nombre, email, rol);
  }
}

async function createProfile(id, nombre, email, rol) {
  console.log(`Creando perfil en public.users_profile para ID: ${id}...`);
  
  // 2. Crear perfil en public.users_profile
  const { error: profileError } = await supabase
    .from('users_profile')
    .upsert({
      id,
      nombre,
      email,
      rol,
      activo: true
    });

  if (profileError) {
    console.error('Error al crear perfil en public.users_profile:', profileError.message);
  } else {
    console.log('Perfil creado exitosamente en public.users_profile.');
    console.log('\n--- Credenciales de Acceso ---');
    console.log(`Email: ${email}`);
    console.log(`Password: password123`);
    console.log('------------------------------');
  }
}

createAdminUser();
