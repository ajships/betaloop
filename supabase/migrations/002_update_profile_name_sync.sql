-- Migration: Update handle_new_user function to extract and sync name from auth.users metadata
-- This modifies the existing function created in migration 001

-- Drop the existing function
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Recreate the function with name extraction logic
CREATE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_name TEXT;
  name_parts TEXT[];
  first_name_val TEXT := NULL;
  last_name_val TEXT := NULL;
BEGIN
  -- Extract name from user metadata (check both raw_user_meta_data and user_metadata)
  user_name := COALESCE(
    CASE WHEN NEW.raw_user_meta_data IS NOT NULL THEN NEW.raw_user_meta_data->>'full_name' ELSE NULL END,
    CASE WHEN NEW.raw_user_meta_data IS NOT NULL THEN NEW.raw_user_meta_data->>'name' ELSE NULL END,
    CASE WHEN NEW.user_metadata IS NOT NULL THEN NEW.user_metadata->>'full_name' ELSE NULL END,
    CASE WHEN NEW.user_metadata IS NOT NULL THEN NEW.user_metadata->>'name' ELSE NULL END,
    NULL
  );

  -- If name exists, split it
  IF user_name IS NOT NULL AND user_name != '' THEN
    -- Split by space
    name_parts := string_to_array(trim(user_name), ' ');
    
    IF array_length(name_parts, 1) = 1 THEN
      -- Single word: put in first_name
      first_name_val := name_parts[1];
    ELSIF array_length(name_parts, 1) >= 2 THEN
      -- Two or more words: first word in first_name, rest in last_name
      first_name_val := name_parts[1];
      last_name_val := array_to_string(name_parts[2:], ' ');
    END IF;
  END IF;

  -- Insert profile with name if available (NULL values are allowed)
  INSERT INTO public.profiles (id, first_name, last_name)
  VALUES (NEW.id, first_name_val, last_name_val)
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
