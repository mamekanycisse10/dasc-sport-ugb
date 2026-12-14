package com.salle.backend_salle_sport.util;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

public final class LangUtil {

    private LangUtil() {}

    public static String resolveLang() {
        RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
        if (attrs instanceof ServletRequestAttributes sra) {
            return resolveLang(sra.getRequest());
        }
        return "fr";
    }

    public static String resolveLang(HttpServletRequest request) {
        if (request == null) return "fr";
        String header = request.getHeader("Accept-Language");
        return resolveLang(header);
    }

    public static String resolveLang(String acceptLanguageHeader) {
        if (acceptLanguageHeader == null) return "fr";
        String v = acceptLanguageHeader.trim().toLowerCase();
        if (v.startsWith("en")) return "en";
        // handle lists like "en-US,en;q=0.9,fr;q=0.8"
        for (String part : v.split(",")) {
            String p = part.trim().toLowerCase();
            if (p.startsWith("en")) return "en";
            if (p.startsWith("fr")) return "fr";
        }
        return "fr";
    }

    public static boolean isEn() {
        return "en".equals(resolveLang());
    }

    public static String pick(String fr, String en) {
        return isEn() ? en : fr;
    }
}
