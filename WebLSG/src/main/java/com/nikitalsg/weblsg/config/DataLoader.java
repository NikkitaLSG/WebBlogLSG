package com.nikitalsg.weblsg.config;

import com.nikitalsg.weblsg.model.User;
import com.nikitalsg.weblsg.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataLoader implements CommandLineRunner {

    @Autowired
    private UserService userService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:admin}")
    private String adminUsername;

    @Value("${app.admin.password:admin123}")
    private String adminPassword;

    @Value("${app.admin.email:admin@vlog.com}")
    private String adminEmail;

    @Override
    public void run(String... args) {
        if (userService.findByUsername(adminUsername).isEmpty()) {
            User admin = new User(adminUsername, adminEmail, passwordEncoder.encode(adminPassword));
            admin.setRole("ADMIN");
            userService.saveUser(admin);
            System.out.println("Создан администратор: " + adminUsername);
        }
    }
}
