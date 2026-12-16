-- 003_seed_janta_accessories.sql
-- Idempotent seed for Janta Accessories default shop profile, appearance, and starter links

do $$
declare
  v_profile_id uuid;
begin
  select id into v_profile_id from public.profiles limit 1;

  if v_profile_id is null then
    insert into public.profiles (
      shop_name,
      username,
      tagline,
      description,
      address,
      profile_image,
      cover_image,
      show_cover_image,
      phone,
      whatsapp_number,
      email,
      instagram_username,
      business_hours,
      category,
      verified_badge,
      is_published
    )
    values (
      'Janta Accessories',
      'jantaaccessories',
      'Mobile Accessories | Gadgets | Best Service',
      'Your one-stop destination in Phaltan for premium mobile cases, tempered glass, fast chargers, smartwatches, earbuds & expert accessory support.',
      'Lakdi Chowk, Ring Rd, Near Juice Farm, Hadco Colony, Phaltan, Maharashtra 415523, India.',
      '/images/janta-avatar.svg',
      '/images/janta-cover.svg',
      true,
      '+91 98765 43210',
      '+91 98765 43210',
      'contact@jantaaccessories.in',
      'jantaaccessories',
      'Mon – Sun: 10:00 AM – 9:30 PM',
      'Mobile Accessories & Gadgets',
      true,
      true
    )
    returning id into v_profile_id;

    insert into public.appearance (
      profile_id,
      theme,
      background_type,
      background_color,
      background_gradient,
      background_image,
      background_overlay_opacity,
      button_color,
      button_text_color,
      button_border_color,
      text_color,
      muted_text_color,
      accent_color,
      card_bg_color,
      button_style,
      button_radius,
      button_shadow,
      font_style,
      profile_shape,
      animation_style
    )
    values (
      v_profile_id,
      'dark-premium',
      'gradient',
      '#09090B',
      'linear-gradient(160deg, #09090B 0%, #111827 55%, #0F172A 100%)',
      '',
      0.65,
      '#18181B',
      '#F8FAFC',
      '#27272A',
      '#F8FAFC',
      '#94A3B8',
      '#38BDF8',
      'rgba(24, 24, 27, 0.85)',
      'lg',
      'lg',
      'medium',
      'jakarta',
      'circle',
      'slide'
    );

    insert into public.links (
      profile_id,
      title,
      url,
      description,
      platform,
      icon,
      is_active,
      display_order,
      featured
    )
    values
      (
        v_profile_id,
        'WhatsApp Contact',
        'https://wa.me/919876543210',
        'Chat with us for product availability & instant orders',
        'whatsapp',
        'whatsapp',
        true,
        0,
        true
      ),
      (
        v_profile_id,
        'Instagram',
        'https://instagram.com/jantaaccessories',
        'Daily arrivals, reels & trending mobile covers',
        'instagram',
        'instagram',
        true,
        1,
        false
      ),
      (
        v_profile_id,
        'Visit Our Shop',
        'https://maps.google.com/?q=Janta+Accessories+Phaltan',
        'Lakdi Chowk, Ring Rd, Phaltan — get live directions',
        'google-maps',
        'google-maps',
        true,
        2,
        false
      ),
      (
        v_profile_id,
        'Google Reviews',
        'https://g.page/r/janta-accessories/review',
        'Loved our service? Share your 5-star review!',
        'google-reviews',
        'google-reviews',
        true,
        3,
        false
      ),
      (
        v_profile_id,
        'YouTube',
        'https://youtube.com/@jantaaccessories',
        'Gadget unboxings, accessory demos & tips',
        'youtube',
        'youtube',
        true,
        4,
        false
      ),
      (
        v_profile_id,
        'Facebook',
        'https://facebook.com/jantaaccessories',
        'Follow our store updates and festival offers',
        'facebook',
        'facebook',
        true,
        5,
        false
      ),
      (
        v_profile_id,
        'Official Website',
        'https://otosolutions.in',
        'Explore our digital storefront & smart catalog',
        'website',
        'website',
        false,
        6,
        false
      );
  end if;
end $$;
